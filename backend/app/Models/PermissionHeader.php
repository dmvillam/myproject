<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string|null $description
 * @property string $key
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'description', 'key'])]
class PermissionHeader extends Model
{
    public const VISIBLE_ID = 1;

    public const CREATE_ID = 2;

    public const UPDATE_ID = 3;

    public const DELETE_ID = 4;
}
