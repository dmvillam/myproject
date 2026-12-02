<?php

namespace App\Http\Requests\Api\V1;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class DeleteUsersRequest extends FormRequest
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
            'ids' => ['required', 'array', 'min:1'],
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
            'ids.required' => 'Selecciona al menos un usuario.',
            'ids.array' => 'Los identificadores deben enviarse como una lista.',
            'ids.min' => 'Selecciona al menos un usuario.',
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

                $ids = $this->input('ids');

                if (! is_array($ids)) {
                    return;
                }

                foreach ($ids as $id) {
                    if (! is_int($id)) {
                        $validator->errors()->add('ids', 'Cada identificador debe ser un número entero.');

                        return;
                    }
                }

                if (count($ids) !== count(array_unique($ids))) {
                    $validator->errors()->add('ids', 'Hay identificadores repetidos.');

                    return;
                }

                $existing = User::query()->whereIn('id', $ids)->pluck('id')->all();

                if (count($existing) !== count($ids)) {
                    $validator->errors()->add('ids', 'Uno de los usuarios ya no existe. Actualiza la lista.');

                    return;
                }

                if (in_array($this->user()?->id, $ids, true)) {
                    $validator->errors()->add('ids', 'No puedes eliminar tu propia cuenta.');
                }
            },
        ];
    }
}
