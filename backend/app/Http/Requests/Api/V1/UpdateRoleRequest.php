<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Role;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpdateRoleRequest extends FormRequest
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
            'name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:255'],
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
            'name.required' => 'El nombre es obligatorio.',
            'name.string' => 'El nombre debe ser texto.',
            'name.max' => 'El nombre no puede superar los 100 caracteres.',
            'description.string' => 'La descripción debe ser texto.',
            'description.max' => 'La descripción no puede superar los 255 caracteres.',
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

                $name = $this->input('name');

                if (! is_string($name) || trim($name) === '') {
                    return;
                }

                $role = $this->route('role');
                $normalized = mb_strtolower(trim($name));

                $query = Role::query();

                if ($role instanceof Role) {
                    $query->whereKeyNot($role->id);
                }

                $exists = $query
                    ->pluck('name')
                    ->contains(fn (string $existing): bool => mb_strtolower(trim($existing)) === $normalized);

                if ($exists) {
                    $validator->errors()->add('name', 'Ya existe un rol con ese nombre.');
                }
            },
        ];
    }

    /**
     * Normalize the input before validation.
     */
    protected function prepareForValidation(): void
    {
        $description = $this->input('description');

        if (is_string($description)) {
            $description = trim($description);

            if ($description === '') {
                $description = null;
            }
        }

        $this->merge([
            'name' => is_string($this->input('name'))
                ? trim($this->input('name'))
                : $this->input('name'),
            'description' => $description,
        ]);
    }
}
