@extends('layouts.app')

@section('title', 'Доступ заборонено')

@section('content')
    <section class="status-page">
        <div class="status-page__signal" aria-hidden="true">
            <span>4</span><i></i><span>3</span>
        </div>
        <div>
            <p class="eyebrow">
                <span aria-hidden="true"></span> Error / forbidden
            </p>
            <h1 class="status-page__title">Недостатньо прав для адмінпанелі.</h1>
            <p class="status-page__text">
                Ваш обліковий запис не має ролі редактора (<code>editor</code>), необхідної для керування каталогом.
            </p>
            <a class="button button--cyan" href="{{ route('catalog.index') }}">
                Перейти до каталогу
            </a>
        </div>
    </section>
@endsection
