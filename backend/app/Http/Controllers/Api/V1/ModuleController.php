<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ModuleResource;
use App\Models\Module;
use Illuminate\Http\JsonResponse;

class ModuleController extends Controller
{
    /**
     * List the navigation modules.
     */
    public function index(): JsonResponse
    {
        $modules = Module::query()
            ->orderBy('order_id')
            ->orderBy('id')
            ->get();

        return response()->json([
            'modules' => ModuleResource::collection($modules)->resolve(),
        ]);
    }
}
