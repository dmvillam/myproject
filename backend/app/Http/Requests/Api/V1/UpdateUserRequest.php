<?php

namespace App\Http\Requests\Api\V1;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateUserRequest extends FormRequest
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
        /** @var User $user */
        $user = $this->route('user');

        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => [
                'sometimes',
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id)->whereNull('deleted_at'),
            ],
            'password' => ['sometimes', 'required', 'string', 'min:8', 'max:255'],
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
            'name.max' => 'El nombre no puede superar los 255 caracteres.',
            'email.required' => 'El correo es obligatorio.',
            'email.string' => 'El correo debe ser texto.',
            'email.email' => 'El correo no tiene un formato válido.',
            'email.max' => 'El correo no puede superar los 255 caracteres.',
            'email.unique' => 'Ese correo ya está registrado.',
            'password.required' => 'La contraseña no puede estar vacía.',
            'password.string' => 'La contraseña debe ser texto.',
            'password.min' => 'La contraseña debe tener al menos 8 caracteres.',
            'password.max' => 'La contraseña no puede superar los 255 caracteres.',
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

                if ($this->hasAny(['field', 'value'])) {
                    if (! in_array($this->input('field'), ['name', 'email'], true)) {
                        $validator->errors()->add('field', 'El campo debe ser name o email.');

                        return;
                    }

                    if (! $this->has('value')) {
                        $validator->errors()->add('value', 'El valor es obligatorio.');

                        return;
                    }

                    if (! is_string($this->input('value'))) {
                        $validator->errors()->add('value', 'El valor debe ser texto.');

                        return;
                    }
                }

                $input = $this->all();

                if (! array_key_exists('name', $input)
                    && ! array_key_exists('email', $input)
                    && ! array_key_exists('password', $input)) {
                    $validator->errors()->add('payload', 'No hay cambios que guardar.');
                }
            },
        ];
    }

    /**
     * Normalize the input before validation.
     *
     * Also accepts the single-field `{field, value}` notation used by the
     * detail dialog and maps it to the canonical `{name}` or `{email}` field.
     */
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('field')) && $this->has('value')) {
            $field = $this->input('field');

            if (in_array($field, ['name', 'email'], true)
                && ! $this->has($field)
                && is_string($this->input('value'))) {
                $this->merge([$field => $this->input('value')]);
            }
        }

        $normalized = [];

        if ($this->has('name')) {
            $normalized['name'] = is_string($this->input('name'))
                ? trim($this->input('name'))
                : $this->input('name');
        }

        if ($this->has('email')) {
            $normalized['email'] = is_string($this->input('email'))
                ? Str::lower(trim($this->input('email')))
                : $this->input('email');
        }

        $this->merge($normalized);
    }
}
