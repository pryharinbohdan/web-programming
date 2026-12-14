<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class LocalUsersSeeder extends Seeder
{
    public function run(): void
    {
        $viewerPassword = env('CATALOG_VIEWER_PASSWORD');
        $editorPassword = env('CATALOG_EDITOR_PASSWORD');

        if (empty($viewerPassword) || empty($editorPassword)) {
            $this->command?->warn('CATALOG_VIEWER_PASSWORD або CATALOG_EDITOR_PASSWORD не задані в .env — пропускаємо створення локальних акаунтів.');

            return;
        }

        $accounts = [
            'viewer@local' => ['name' => 'Viewer', 'password' => $viewerPassword, 'role' => 'viewer'],
            'editor@local' => ['name' => 'Editor', 'password' => $editorPassword, 'role' => 'editor'],
        ];

        foreach ($accounts as $email => $data) {
            $user = User::firstOrNew(['email' => $email]);
            $user->name = $data['name'];
            $user->password = Hash::make($data['password']);
            $user->role = $data['role'];
            $user->email_verified_at = now();
            $user->save();
        }

        $this->command?->info('Локальні акаунти оновлено: viewer@local (viewer), editor@local (editor)');
    }
}
