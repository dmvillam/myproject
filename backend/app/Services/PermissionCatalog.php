<?php

namespace App\Services;

use App\Models\Module;
use App\Models\Permission;
use App\Models\PermissionHeader;
use Illuminate\Support\Facades\DB;

final class PermissionCatalog
{
    /**
     * Rebuild the permission catalogue from modules and permission headers.
     */
    public function sync(): PermissionSyncResult
    {
        return DB::transaction(function (): PermissionSyncResult {
            $disabled = array_values(array_filter(
                (array) config('permissions.disabled', []),
                fn (mixed $label): bool => is_string($label),
            ));

            $modules = Module::query()
                ->whereNotNull('relative_href')
                ->with('parent')
                ->orderBy('order_id')
                ->orderBy('id')
                ->get();

            $headers = PermissionHeader::query()
                ->orderBy('id')
                ->get();

            /** @var array<string, bool> $labels */
            $labels = [];

            foreach ($modules as $module) {
                foreach ($headers as $header) {
                    $label = $module->path().'.'.$header->key;
                    $labels[$label] = ! in_array($label, $disabled, true);
                }
            }

            $existing = Permission::query()->pluck('label')->all();
            $created = 0;
            $updated = 0;

            foreach ($labels as $label => $enable) {
                $permission = Permission::query()->firstOrNew(['label' => $label]);
                $isNew = ! $permission->exists;

                $permission->enable = $enable;
                $changed = $permission->isDirty('enable');

                if ($isNew || $changed) {
                    $permission->save();

                    if ($isNew) {
                        $created++;
                    } else {
                        $updated++;
                    }
                }
            }

            $obsolete = array_values(array_diff($existing, array_keys($labels)));
            $deleted = $obsolete === []
                ? 0
                : Permission::query()->whereIn('label', $obsolete)->delete();

            $disabledIds = Permission::query()
                ->where('enable', false)
                ->pluck('id');

            $detached = $disabledIds->isEmpty()
                ? 0
                : DB::table('permission_role')->whereIn('permission_id', $disabledIds)->delete();

            app(UserPermissions::class)->flush();

            return new PermissionSyncResult(
                created: $created,
                updated: $updated,
                deleted: $deleted,
                detached: $detached,
            );
        });
    }
}
