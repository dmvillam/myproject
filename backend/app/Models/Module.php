<?php

namespace App\Models;

use Database\Factories\ModuleFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string|null $description
 * @property int|null $parent_id
 * @property int $order_id
 * @property string|null $relative_href
 * @property string|null $icon
 * @property string $key
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Module|null $parent
 */
#[Fillable(['name', 'description', 'parent_id', 'order_id', 'relative_href', 'icon', 'key'])]
class Module extends Model
{
    /** @use HasFactory<ModuleFactory> */
    use HasFactory;

    public const SYSTEM_ID = 1;

    public const USERS_ID = 2;

    public const ROLES_ID = 3;

    public const SYSTEM_KEY = 'system';

    public const USERS_KEY = 'users';

    public const ROLES_KEY = 'roles';

    /**
     * Get the parent module.
     *
     * @return BelongsTo<Module, $this>
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    /**
     * Get the child modules.
     *
     * @return HasMany<Module, $this>
     */
    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    /**
     * Build the full dotted key of the module (for example, `system.users`).
     */
    public function path(): string
    {
        $segments = [$this->key];
        $parent = $this->parent;

        while ($parent !== null) {
            array_unshift($segments, $parent->key);
            $parent = $parent->parent;
        }

        return implode('.', $segments);
    }
}
