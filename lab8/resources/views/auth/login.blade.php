<!doctype html>
<html lang="uk">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Увійти · {{ config('app.name') }}</title>
    <style>
        * { box-sizing: border-box; }
        body { font-family: system-ui, sans-serif; background: #f3f5f8; color: #1d2738; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 1rem; }
        .login-card { background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,.08); width: 100%; max-width: 400px; }
        .login-card h1 { margin: 0 0 1.5rem; font-size: 1.5rem; text-align: center; }
        .form-group { margin-bottom: 1rem; }
        label { display: block; margin-bottom: .5rem; font-weight: 500; }
        input[type="email"], input[type="password"] { width: 100%; padding: .6rem .8rem; border: 1px solid #d0d5dd; border-radius: 6px; font-size: 1rem; }
        input:focus { outline: none; border-color: #3d7885; box-shadow: 0 0 0 3px rgba(61,120,133,.15); }
        .errors { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: .75rem; border-radius: 6px; margin-bottom: 1rem; font-size: .875rem; }
        .errors ul { margin: 0; padding-left: 1.25rem; }
        button { width: 100%; padding: .7rem; background: #3d7885; color: white; border: none; border-radius: 6px; font-size: 1rem; font-weight: 600; cursor: pointer; }
        button:hover { filter: brightness(1.06); }
        .login-back { display: block; margin-top: 1rem; text-align: center; font-size: .875rem; color: #3d7885; text-decoration: none; }
        .login-back:hover { text-decoration: underline; }
    </style>
</head>
<body>
    <div class="login-card">
        <h1>Увійти до адмінки</h1>

        @if ($errors->any())
            <div class="errors" role="alert">
                <ul>
                    @foreach ($errors->all() as $error)
                        <li>{{ $error }}</li>
                    @endforeach
                </ul>
            </div>
        @endif

        <form method="POST" action="{{ route('login') }}">
            @csrf

            <div class="form-group">
                <label for="email">Email</label>
                <input type="email" id="email" name="email" value="{{ old('email') }}" required autocomplete="email" autofocus>
            </div>

            <div class="form-group">
                <label for="password">Пароль</label>
                <input type="password" id="password" name="password" required autocomplete="current-password">
            </div>

            <button type="submit">Увійти</button>
        </form>

        <a class="login-back" href="{{ route('catalog.index') }}">← Повернутися до каталогу</a>
    </div>
</body>
</html>
