<?php

namespace Tests\Feature;

use App\Events\ProductCreated;
use App\Jobs\SendNewProductEmail;
use App\Mail\NewProductMail;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Broadcasting\BroadcastEvent;
use Illuminate\Broadcasting\Channel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class Lab8QueueAndBroadcastTest extends TestCase
{
    use RefreshDatabase;

    private User $editor;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        config([
            'sanctum.stateful' => ['localhost:8085'],
            'mail.new_product_to' => 'student@example.test',
        ]);

        $this->editor = new User([
            'name' => 'Editor',
            'email' => 'editor@local',
            'password' => Hash::make('Editor123!'),
        ]);
        $this->editor->role = 'editor';
        $this->editor->save();
    }

    public function test_public_pages_include_notifications_mount_container(): void
    {
        $this->get('/catalog')
            ->assertOk()
            ->assertSee('id="product-notifications-root"', false);
    }

    public function test_creating_product_dispatches_email_job_and_broadcast_event_on_separate_queues(): void
    {
        Queue::fake();

        $category = Category::firstOrFail();

        $response = $this->actingAs($this->editor)
            ->withHeader('Referer', 'http://localhost:8085')
            ->postJson('/api/products', [
                'title' => 'ASUS Lab8 Ultrabook',
                'slug' => 'asus-lab8-ultrabook',
                'category_id' => $category->id,
                'price' => 42900,
            ]);

        $response->assertCreated();

        $product = Product::where('slug', 'asus-lab8-ultrabook')->firstOrFail();

        Queue::assertPushedOn('mail', SendNewProductEmail::class, function (SendNewProductEmail $job) use ($product): bool {
            return $job->productId === $product->id;
        });

        Queue::assertPushedOn('broadcasts', BroadcastEvent::class, function (BroadcastEvent $queued): bool {
            return $queued->event instanceof ProductCreated
                && $queued->event->id > 0
                && $queued->event->title === 'ASUS Lab8 Ultrabook'
                && str_contains($queued->event->url, '/catalog/asus-lab8-ultrabook');
        });
    }

    public function test_validation_error_422_does_not_create_product_or_dispatch_jobs(): void
    {
        Queue::fake();
        Event::fake([ProductCreated::class]);

        $this->actingAs($this->editor)
            ->withHeader('Referer', 'http://localhost:8085')
            ->postJson('/api/products', [
                'title' => '',
                'slug' => 'invalid-product',
                'category_id' => 999999,
                'price' => -10,
            ])
            ->assertUnprocessable();

        $this->assertDatabaseMissing('products', ['slug' => 'invalid-product']);
        Queue::assertNothingPushed();
        Event::assertNotDispatched(ProductCreated::class);
    }

    public function test_updating_and_deleting_product_do_not_dispatch_new_product_notifications(): void
    {
        Queue::fake();
        Event::fake([ProductCreated::class]);

        $product = Product::firstOrFail();

        $this->actingAs($this->editor)
            ->withHeader('Referer', 'http://localhost:8085')
            ->patchJson("/api/products/{$product->id}", [
                'title' => 'Оновлена назва без сповіщення',
            ])
            ->assertOk();

        $this->actingAs($this->editor)
            ->withHeader('Referer', 'http://localhost:8085')
            ->deleteJson("/api/products/{$product->id}")
            ->assertNoContent();

        Queue::assertNothingPushed();
        Event::assertNotDispatched(ProductCreated::class);
    }

    public function test_draft_product_is_not_broadcast_to_public_channel(): void
    {
        Event::fake([ProductCreated::class]);
        Queue::fake();

        $category = Category::firstOrFail();

        $this->actingAs($this->editor)
            ->withHeader('Referer', 'http://localhost:8085')
            ->postJson('/api/products', [
                'title' => 'Прихований тестовий товар',
                'slug' => 'hidden-draft-product',
                'category_id' => $category->id,
                'price' => 15000,
                'status' => 'Чернетка',
            ])
            ->assertCreated();

        Event::assertNotDispatched(ProductCreated::class);
        Queue::assertPushedOn('mail', SendNewProductEmail::class);
    }

    public function test_send_new_product_email_job_sends_mailable_without_requeueing(): void
    {
        Mail::fake();

        $product = Product::firstOrFail();

        $job = new SendNewProductEmail($product->id);
        $this->assertInstanceOf(ShouldQueue::class, $job);
        $this->assertSame('mail', $job->queue);
        $this->assertSame(3, $job->tries);
        $this->assertSame(5, $job->backoff);

        $job->handle();

        Mail::assertSent(NewProductMail::class, function (NewProductMail $mail) use ($product): bool {
            return $mail->hasTo('student@example.test')
                && $mail->productTitle === $product->title
                && str_contains($mail->productUrl, '/catalog/'.$product->slug);
        });

        Mail::assertNothingQueued();
    }

    public function test_new_product_mail_contains_title_and_public_link(): void
    {
        $mailable = new NewProductMail(
            productTitle: 'Lenovo ThinkPad Test',
            productUrl: 'http://localhost:8085/catalog/lenovo-thinkpad-test',
            categoryName: 'Ноутбук',
            formattedPrice: '54 900 ₴',
        );

        $this->assertNotInstanceOf(ShouldQueue::class, $mailable);
        $mailable->assertSeeInHtml('Lenovo ThinkPad Test');
        $mailable->assertSeeInHtml('http://localhost:8085/catalog/lenovo-thinkpad-test');
    }

    public function test_product_created_event_contract_and_safe_public_payload(): void
    {
        $event = new ProductCreated(
            id: 77,
            title: 'Dell UltraSharp 27',
            url: 'http://localhost:8085/catalog/dell-ultrasharp-27',
        );

        $this->assertInstanceOf(ShouldBroadcast::class, $event);
        $this->assertInstanceOf(ShouldDispatchAfterCommit::class, $event);
        $this->assertSame('product.created', $event->broadcastAs());
        $this->assertSame('broadcasts', $event->broadcastQueue());

        $channels = $event->broadcastOn();
        $this->assertCount(1, $channels);
        $this->assertInstanceOf(Channel::class, $channels[0]);
        $this->assertSame('products', $channels[0]->name);

        $this->assertSame([
            'id' => 77,
            'title' => 'Dell UltraSharp 27',
            'url' => 'http://localhost:8085/catalog/dell-ultrasharp-27',
        ], $event->broadcastWith());
    }
}
