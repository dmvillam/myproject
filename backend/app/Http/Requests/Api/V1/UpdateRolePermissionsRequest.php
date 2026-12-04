<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Permission;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpdateRolePermissionsRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'permissions' => ['present', 'array'],
            'permissions.*' => ['string'],
        ];
    }

    /**
     * Get the validation messages that apply to the request.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'permissions.present' => 'Los permisos son obligatorios.',
            'permissions.array' => 'Los permisos deben enviarse como una lista.',
            'permissions.*.string' => 'Cada permiso debe ser texto.',
        ];
    }

    /**
     * Get the "after" validation callables.
     *
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $permissions = $this->input('permissions');

                if (! is_array($permissions)) {
                    return;
                }

                $catalog = Permission::query()->pluck('enable', 'label');

                foreach ($permissions as $index => $label) {
                    if (! is_string($label)) {
                        continue;
                    }

                    if (! $catalog->has($label)) {
                        $validator->errors()->add(
                            "permissions.{$index}",
                            'El permiso indicado no existe.',
                        );

                        continue;
                    }

                    if (! $catalog->get($label)) {
                        $validator->errors()->add(
                            "permissions.{$index}",
                            'El permiso indicado no está disponible.',
                        );
                    }
                }
            },
        ];
    }

    /**
     * Normalize the input before validation.
     */
    protected function prepareForValidation(): void
    {
        $permissions = $this->input('permissions');

        if (! is_array($permissions)) {
            return;
        }

        $normalized = [];
        $seen = [];

        foreach ($permissions as $permission) {
            $value = is_string($permission) ? trim($permission) : $permission;

            if (is_string($value)) {
                if (isset($seen[$value])) {
                    continue;
                }

                $seen[$value] = true;
            }

            $normalized[] = $value;
        }

        $this->merge(['permissions' => $normalized]);
    }
}
