<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NewProductMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly string $productTitle,
        public readonly string $productUrl,
        public readonly ?string $categoryName = null,
        public readonly ?string $formattedPrice = null,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Новий товар у каталозі: '.$this->productTitle,
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'mail.products.created',
            with: [
                'productTitle' => $this->productTitle,
                'productUrl' => $this->productUrl,
                'categoryName' => $this->categoryName,
                'formattedPrice' => $this->formattedPrice,
            ],
        );
    }

    /**
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}
