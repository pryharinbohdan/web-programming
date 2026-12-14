<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\LocalUsersSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthAccessTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        config(['sanctum.stateful' => ['localhost:8085']]);
    }

    public function test_public_catalog_routes_are_accessible_to_guests(): void
    {
        $this->get('/')->assertOk();
        $this->get('/catalog')->assertOk();
        $this->getJson('/api/catalog')->assertOk();
    }

    public function test_guest_is_redirected_from_admin_and_gets_401_from_admin_api(): void
    {
        $this->get('/admin')->assertRedirect('/login');
        $this->get('/admin/products')->assertRedirect('/login');
        $this->get('/admin/categories')->assertRedirect('/login');

        $this->getJson('/api/products')->assertUnauthorized();
        $this->getJson('/api/categories')->assertUnauthorized();
    }

    public function test_registration_route_is_disabled(): void
    {
        $this->get('/register')->assertNotFound();
    }

    public function test_viewer_can_login_but_receives_403_for_admin_and_admin_api(): void
    {
        $viewer = new User([
            'name' => 'Viewer',
            'email' => 'viewer@local',
            'password' => Hash::make('Viewer123!'),
        ]);
        $viewer->role = 'viewer';
        $viewer->save();

        $this->post('/login', [
            'email' => 'viewer@local',
            'password' => 'Viewer123!',
        ])->assertRedirect('/admin');

        $this->get('/admin')->assertForbidden();
        $this->withHeader('Referer', 'http://localhost:8085')
            ->getJson('/api/categories')
            ->assertForbidden();

        $product = Product::firstOrFail();
        $this->withHeader('Referer', 'http://localhost:8085')
            ->patchJson("/api/products/{$product->id}", ['title' => 'Blocked'])
            ->assertForbidden();
    }

    public function test_editor_can_login_access_admin_and_update_product(): void
    {
        $editor = new User([
            'name' => 'Editor',
            'email' => 'editor@local',
            'password' => Hash::make('Editor123!'),
        ]);
        $editor->role = 'editor';
        $editor->save();

        $this->post('/login', [
            'email' => 'editor@local',
            'password' => 'Editor123!',
        ])->assertRedirect('/admin');

        $this->get('/admin')->assertOk();
        $this->withHeader('Referer', 'http://localhost:8085')
            ->getJson('/api/products')
            ->assertOk();

        $product = Product::firstOrFail();
        $category = Category::firstOrFail();

        $this->withHeader('Referer', 'http://localhost:8085')
            ->patchJson("/api/products/{$product->id}", [
                'title' => 'Оновлений тестовий товар',
                'slug' => $product->slug,
                'category_id' => $category->id,
                'price' => 19999,
            ])
            ->assertOk()
            ->assertJsonPath('data.title', 'Оновлений тестовий товар');
    }

    public function test_logout_revokes_session_and_api_returns_401(): void
    {
        $editor = new User([
            'name' => 'Editor',
            'email' => 'editor@local',
            'password' => Hash::make('Editor123!'),
        ]);
        $editor->role = 'editor';
        $editor->save();

        $this->post('/login', [
            'email' => 'editor@local',
            'password' => 'Editor123!',
        ])->assertRedirect('/admin');

        $this->post('/logout')->assertRedirect('/');

        $this->withHeader('Referer', 'http://localhost:8085')
            ->getJson('/api/categories')
            ->assertUnauthorized();

        $this->get('/catalog')->assertOk();
    }

    public function test_local_users_seeder_sets_roles_explicitly_without_mass_assignment(): void
    {
        putenv('CATALOG_VIEWER_PASSWORD=TestViewer123!');
        putenv('CATALOG_EDITOR_PASSWORD=TestEditor123!');

        try {
            $seeder = new LocalUsersSeeder();
            $seeder->run();
            $seeder->run(); // ідемпотентність

            $this->assertSame('viewer', User::where('email', 'viewer@local')->firstOrFail()->role);
            $this->assertSame('editor', User::where('email', 'editor@local')->firstOrFail()->role);
        } finally {
            putenv('CATALOG_VIEWER_PASSWORD');
            putenv('CATALOG_EDITOR_PASSWORD');
        }
    }
}
