<x-mail::message>
# Новий товар у каталозі

До каталогу **{{ config('app.name') }}** додано нову позицію: **{{ $productTitle }}**.

@if($categoryName || $formattedPrice)
@if($categoryName)
- **Категорія:** {{ $categoryName }}
@endif
@if($formattedPrice)
- **Ціна:** {{ $formattedPrice }}
@endif
@endif

<x-mail::button :url="$productUrl">
Переглянути товар
</x-mail::button>

Якщо кнопка не відкривається, скористайтеся посиланням: {{ $productUrl }}

Дякуємо,<br>
{{ config('app.name') }}
</x-mail::message>
