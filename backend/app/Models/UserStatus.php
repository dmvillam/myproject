<?php

namespace App\Models;

use Database\Factories\UserStatusFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $label
 * @property string|null $description
 */
#[Fillable(['label', 'description'])]
class UserStatus extends Model
{
    /** @use HasFactory<UserStatusFactory> */
    use HasFactory;

    public const ACTIVE_ID = 1;

    public const PENDING_ID = 2;

    public const INACTIVE_ID = 3;

    /**
     * The table does not use timestamps.
     *
     * @var bool
     */
    public $timestamps = false;

    /**
     * Get the users with this status.
     *
     * @return HasMany<User, $this>
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class, 'status_id');
    }
}
