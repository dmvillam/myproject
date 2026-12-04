<?php

namespace App\Services;

final readonly class PermissionSyncResult
{
    public function __construct(
        public int $created = 0,
        public int $updated = 0,
        public int $deleted = 0,
        public int $detached = 0,
    ) {}
}
