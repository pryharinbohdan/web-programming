<?php

use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ProductController;
use Illuminate\Support\Facades\Route;

// Публічний каталог (Lab 3)
Route::get('/catalog', [CatalogController::class, 'index'])->name('api.catalog.index');
Route::get('/catalog/{slug}', [CatalogController::class, 'show'])->name('api.catalog.show');

// Адмінські API — сесійна автентифікація через Sanctum + перевірка ролі
Route::middleware(['auth:sanctum', 'can:manage-catalog'])->group(function () {
    Route::apiResource('products', ProductController::class)->names('api.products');
    Route::apiResource('categories', CategoryController::class)->names('api.categories');
});