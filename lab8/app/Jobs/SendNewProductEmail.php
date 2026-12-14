<?php

namespace App\Jobs;

use App\Mail\NewProductMail;
use App\Models\Product;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;

class SendNewProductEmail implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $backoff = 5;

    public int $timeout = 60;

    public function __construct(
        public readonly int $productId,
    ) {
        $this->onQueue('mail');
    }

    public function handle(): void
    {
        $product = Product::query()->with('category')->find($this->productId);

        if (! $product) {
            return;
        }

        $recipient = config('mail.new_product_to');
        if (empty($recipient)) {
            return;
        }

        $productUrl = route('catalog.show', $product->slug);
        $formattedPrice = number_format((float) $product->price, 0, ',', ' ').' '.$product->currency;

        Mail::to($recipient)->send(new NewProductMail(
            productTitle: $product->title,
            productUrl: $productUrl,
            categoryName: $product->category?->name,
            formattedPrice: $formattedPrice,
        ));
    }
}
