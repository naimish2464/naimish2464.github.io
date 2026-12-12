import { useState } from 'react';
import { useInquiryForm } from '../../hooks/useInquiryForm';
import {
  CONTACT_BUDGET_OPTIONS,
  firstErrorField,
  getEmailError,
  getMessageError,
  getNameError,
  getOptionalChoiceError,
  normalizeEmail,
} from '../../lib/formValidation';
import { FieldError } from './FieldError';
import { FormAlert } from './FormAlert';
import { HoneypotField } from './HoneypotField';
import { TurnstileWidget, isTurnstileRequired } from './TurnstileWidget';
import {
  fieldClassName,
  inputClassName,
  labelClassName,
  selectClassName,
  submitButtonClassName,
} from './formStyles';

type ContactField = 'full_name' | 'email' | 'budget_range' | 'message';

type ContactErrors = Partial<Record<ContactField, string>>;

const FIELD_ORDER: ContactField[] = ['full_name', 'email', 'budget_range', 'message'];

const FIELD_IDS: Record<ContactField, string> = {
  full_name: 'contact-full-name',
  email: 'contact-email',
  budget_range: 'contact-budget',
  message: 'contact-message',
};

export function ContactForm() {
  const [turnstileToken, setTurnstileToken] = useState('');
  const [localError, setLocalError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ContactErrors>({});
  const [sentByEmail, setSentByEmail] = useState(false);
  const { status, errorMessage, isSubmitting, isSuccess, handleSubmit, clearFeedback } = useInquiryForm({
    formSource: 'contact',
  });

  const clearFieldError = (field: ContactField) => {
    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();
    setLocalError('');
    setFieldErrors({});

    if (isTurnstileRequired() && !turnstileToken) {
      setLocalError('Please complete the security check before submitting.');
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);
    const fullName = String(formData.get('full_name') ?? '').trim().replace(/\s+/g, ' ');
    const email = normalizeEmail(String(formData.get('email') ?? ''));
    const budget = String(formData.get('budget_range') ?? '').trim();
    const message = String(formData.get('message') ?? '').trim();

    const errors: ContactErrors = {};
    const nameError = getNameError(fullName, 'name');
    const emailError = getEmailError(email);
    const budgetError = getOptionalChoiceError(budget, CONTACT_BUDGET_OPTIONS);
    const messageError = getMessageError(message, 10, 500);

    if (nameError) errors.full_name = nameError;
    if (emailError) errors.email = emailError;
    if (budgetError) errors.budget_range = budgetError;
    if (messageError) errors.message = messageError;

    const firstInvalid = firstErrorField(errors, FIELD_ORDER);
    if (firstInvalid) {
      setFieldErrors(errors);
      setLocalError('Please fix the highlighted fields and try again.');
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }

    const result = await handleSubmit(
      {
        full_name: fullName,
        email,
        budget_range: budget || undefined,
        message,
        turnstile_token: turnstileToken || undefined,
      },
      form
    );

    if (!result) {
      setTurnstileToken('');
      return;
    }

    setSentByEmail(result.method === 'mailto');
    setTurnstileToken('');
  };

  return (
    <form onSubmit={onSubmit} className="relative space-y-6" noValidate>
      <HoneypotField id="contact-website" />

      {isSuccess && (
        <FormAlert
          type="success"
          message={
            sentByEmail
              ? 'Your email app should open with this message. Send the email to complete it.'
              : "Your message was sent successfully. I'll get back to you within 24 hours."
          }
        />
      )}

      {(localError || (status === 'error' && errorMessage)) && (
        <FormAlert type="error" message={localError || errorMessage} />
      )}

      <div>
        <label htmlFor="contact-full-name" className={labelClassName}>
          Name
        </label>
        <input
          id="contact-full-name"
          type="text"
          name="full_name"
          required
          maxLength={80}
          autoComplete="name"
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.full_name)}
          aria-describedby={fieldErrors.full_name ? 'contact-full-name-error' : undefined}
          className={fieldClassName(inputClassName, Boolean(fieldErrors.full_name))}
          placeholder="Your full name"
          onChange={() => clearFieldError('full_name')}
        />
        <FieldError id="contact-full-name-error" message={fieldErrors.full_name} />
      </div>

      <div>
        <label htmlFor="contact-email" className={labelClassName}>
          Email
        </label>
        <input
          id="contact-email"
          type="email"
          name="email"
          required
          maxLength={254}
          autoComplete="email"
          inputMode="email"
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? 'contact-email-error' : undefined}
          className={fieldClassName(inputClassName, Boolean(fieldErrors.email))}
          placeholder="your.email@example.com"
          onChange={() => clearFieldError('email')}
        />
        <FieldError id="contact-email-error" message={fieldErrors.email} />
      </div>

      <div>
        <label htmlFor="contact-budget" className={labelClassName}>
          Budget
        </label>
        <select
          id="contact-budget"
          name="budget_range"
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.budget_range)}
          aria-describedby={fieldErrors.budget_range ? 'contact-budget-error' : undefined}
          className={fieldClassName(selectClassName, Boolean(fieldErrors.budget_range))}
          defaultValue=""
          onChange={() => clearFieldError('budget_range')}
        >
          <option value="" disabled>
            Select your budget
          </option>
          <option value="<$500">&lt;$500</option>
          <option value="$500-$1000">$500-$1000</option>
          <option value="$1000-$2500">$1000-$2500</option>
          <option value="$2500+">$2500+</option>
        </select>
        <FieldError id="contact-budget-error" message={fieldErrors.budget_range} />
      </div>

      <div>
        <label htmlFor="contact-message" className={labelClassName}>
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          maxLength={500}
          required
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.message)}
          aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
          className={fieldClassName(`${inputClassName} resize-vertical`, Boolean(fieldErrors.message))}
          placeholder="Tell me about your project..."
          onChange={() => clearFieldError('message')}
        />
        <FieldError id="contact-message-error" message={fieldErrors.message} />
      </div>

      <TurnstileWidget onTokenChange={setTurnstileToken} onExpire={() => setTurnstileToken('')} />

      <button
        type="submit"
        disabled={isSubmitting || (isTurnstileRequired() && !turnstileToken)}
        className={submitButtonClassName}
      >
        {isSubmitting ? (
          <>
            <i className="ri-loader-4-line animate-spin mr-2"></i>
            SENDING...
          </>
        ) : (
          <>
            SEND MESSAGE <i className="ri-send-plane-line ml-2"></i>
          </>
        )}
      </button>
    </form>
  );
}
