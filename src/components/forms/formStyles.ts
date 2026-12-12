export const inputClassName =
  'w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg focus:outline-none focus:border-cyan-400 transition-colors text-white placeholder:text-gray-500';

export const selectClassName =
  'form-select w-full px-4 py-3 pr-10 bg-[#111827] border border-white/20 rounded-lg focus:outline-none focus:border-cyan-400 transition-colors text-white cursor-pointer';

export const selectPlaceholderClassName = 'text-gray-400';

export const labelClassName =
  'block text-sm font-medium text-gray-400 mb-2 uppercase tracking-wider';

export const submitButtonClassName =
  'btn-base btn-primary btn-block';

export const invalidFieldClassName = 'border-red-400 focus:border-red-400';

export function fieldClassName(baseClassName: string, hasError: boolean) {
  return hasError ? `${baseClassName} ${invalidFieldClassName}` : baseClassName;
}
