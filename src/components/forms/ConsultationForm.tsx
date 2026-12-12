import { useState } from 'react';
import { useInquiryForm } from '../../hooks/useInquiryForm';
import {
  CONSULTATION_BUDGET_OPTIONS,
  CONSULTATION_SERVICE_OPTIONS,
  CONSULTATION_TIMELINE_OPTIONS,
  firstErrorField,
  getChoiceError,
  getEmailError,
  getMessageError,
  getNameError,
  getOptionalTextError,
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

type ConsultationField =
  | 'full_name'
  | 'email'
  | 'company_name'
  | 'service'
  | 'budget_range'
  | 'timeline'
  | 'message';

type ConsultationErrors = Partial<Record<ConsultationField, string>>;

const FIELD_ORDER: ConsultationField[] = [
  'full_name',
  'email',
  'company_name',
  'service',
  'budget_range',
  'timeline',
  'message',
];

const FIELD_IDS: Record<ConsultationField, string> = {
  full_name: 'consultation-full-name',
  email: 'consultation-email',
  company_name: 'consultation-company',
  service: 'consultation-service',
  budget_range: 'consultation-budget',
  timeline: 'consultation-timeline',
  message: 'consultation-message',
};

export function ConsultationForm() {
  const [turnstileToken, setTurnstileToken] = useState('');
  const [localError, setLocalError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ConsultationErrors>({});
  const [sentByEmail, setSentByEmail] = useState(false);
  const { status, errorMessage, isSubmitting, isSuccess, handleSubmit, clearFeedback } = useInquiryForm({
    formSource: 'consultation',
  });

  const clearFieldError = (field: ConsultationField) => {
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
    const companyName = String(formData.get('company_name') ?? '').trim();
    const service = String(formData.get('service') ?? '').trim();
    const budget = String(formData.get('budget_range') ?? '').trim();
    const timeline = String(formData.get('timeline') ?? '').trim();
    const message = String(formData.get('message') ?? '').trim();

    const errors: ConsultationErrors = {};
    const nameError = getNameError(fullName, 'full name');
    const emailError = getEmailError(email);
    const companyError = getOptionalTextError(companyName, 'Company name', 120);
    const serviceError = getChoiceError(service, CONSULTATION_SERVICE_OPTIONS, 'Please select a service.');
    const budgetError = getChoiceError(budget, CONSULTATION_BUDGET_OPTIONS, 'Please select a budget range.');
    const timelineError = getChoiceError(timeline, CONSULTATION_TIMELINE_OPTIONS, 'Please select an expected timeline.');
    const messageError = getMessageError(message, 20, 2000);

    if (nameError) errors.full_name = nameError;
    if (emailError) errors.email = emailError;
    if (companyError) errors.company_name = companyError;
    if (serviceError) errors.service = serviceError;
    if (budgetError) errors.budget_range = budgetError;
    if (timelineError) errors.timeline = timelineError;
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
        company_name: companyName || undefined,
        service,
        budget_range: budget,
        timeline,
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
      <HoneypotField id="consultation-website" />

      {isSuccess && (
        <FormAlert
          type="success"
          message={
            sentByEmail
              ? 'Your email app should open with this request. Send the email to complete it.'
              : "Your consultation request was submitted. I'll reach out within 24 hours to schedule your free call."
          }
        />
      )}

      {(localError || (status === 'error' && errorMessage)) && (
        <FormAlert type="error" message={localError || errorMessage} />
      )}

      <div className="grid sm:grid-cols-2 gap-6">
        <div>
          <label htmlFor="consultation-full-name" className={labelClassName}>
            Full Name
          </label>
          <input
            id="consultation-full-name"
            type="text"
            name="full_name"
            required
            maxLength={80}
            autoComplete="name"
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.full_name)}
            aria-describedby={fieldErrors.full_name ? 'consultation-full-name-error' : undefined}
            className={fieldClassName(inputClassName, Boolean(fieldErrors.full_name))}
            placeholder="Your full name"
            onChange={() => clearFieldError('full_name')}
          />
          <FieldError id="consultation-full-name-error" message={fieldErrors.full_name} />
        </div>

        <div>
          <label htmlFor="consultation-email" className={labelClassName}>
            Email
          </label>
          <input
            id="consultation-email"
            type="email"
            name="email"
            required
            maxLength={254}
            autoComplete="email"
            inputMode="email"
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'consultation-email-error' : undefined}
            className={fieldClassName(inputClassName, Boolean(fieldErrors.email))}
            placeholder="your.email@example.com"
            onChange={() => clearFieldError('email')}
          />
          <FieldError id="consultation-email-error" message={fieldErrors.email} />
        </div>
      </div>

      <div>
        <label htmlFor="consultation-company" className={labelClassName}>
          Company Name
        </label>
        <input
          id="consultation-company"
          type="text"
          name="company_name"
          maxLength={120}
          autoComplete="organization"
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.company_name)}
          aria-describedby={fieldErrors.company_name ? 'consultation-company-error' : undefined}
          className={fieldClassName(inputClassName, Boolean(fieldErrors.company_name))}
          placeholder="Optional"
          onChange={() => clearFieldError('company_name')}
        />
        <FieldError id="consultation-company-error" message={fieldErrors.company_name} />
      </div>

      <div>
        <label htmlFor="consultation-service" className={labelClassName}>
          Service Required
        </label>
        <select
          id="consultation-service"
          name="service"
          required
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.service)}
          aria-describedby={fieldErrors.service ? 'consultation-service-error' : undefined}
          className={fieldClassName(selectClassName, Boolean(fieldErrors.service))}
          defaultValue=""
          onChange={() => clearFieldError('service')}
        >
          <option value="" disabled>
            Select a service
          </option>
          {CONSULTATION_SERVICE_OPTIONS.map((service) => (
            <option key={service} value={service}>
              {service}
            </option>
          ))}
        </select>
        <FieldError id="consultation-service-error" message={fieldErrors.service} />
      </div>

      <div className="grid sm:grid-cols-2 gap-6">
        <div>
          <label htmlFor="consultation-budget" className={labelClassName}>
            Budget Range
          </label>
          <select
            id="consultation-budget"
            name="budget_range"
            required
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.budget_range)}
            aria-describedby={fieldErrors.budget_range ? 'consultation-budget-error' : undefined}
            className={fieldClassName(selectClassName, Boolean(fieldErrors.budget_range))}
            defaultValue=""
            onChange={() => clearFieldError('budget_range')}
          >
            <option value="" disabled>
              Select budget range
            </option>
            {CONSULTATION_BUDGET_OPTIONS.map((budget) => (
              <option key={budget} value={budget}>
                {budget}
              </option>
            ))}
          </select>
          <FieldError id="consultation-budget-error" message={fieldErrors.budget_range} />
        </div>

        <div>
          <label htmlFor="consultation-timeline" className={labelClassName}>
            Expected Timeline
          </label>
          <select
            id="consultation-timeline"
            name="timeline"
            required
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.timeline)}
            aria-describedby={fieldErrors.timeline ? 'consultation-timeline-error' : undefined}
            className={fieldClassName(selectClassName, Boolean(fieldErrors.timeline))}
            defaultValue=""
            onChange={() => clearFieldError('timeline')}
          >
            <option value="" disabled>
              Select expected timeline
            </option>
            {CONSULTATION_TIMELINE_OPTIONS.map((timeline) => (
              <option key={timeline} value={timeline}>
                {timeline}
              </option>
            ))}
          </select>
          <FieldError id="consultation-timeline-error" message={fieldErrors.timeline} />
        </div>
      </div>

      <div>
        <label htmlFor="consultation-message" className={labelClassName}>
          Project Description
        </label>
        <textarea
          id="consultation-message"
          name="message"
          rows={5}
          maxLength={2000}
          required
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.message)}
          aria-describedby={fieldErrors.message ? 'consultation-message-error' : undefined}
          className={fieldClassName(`${inputClassName} resize-vertical`, Boolean(fieldErrors.message))}
          placeholder="Describe your project goals, challenges, and what success looks like..."
          onChange={() => clearFieldError('message')}
        />
        <FieldError id="consultation-message-error" message={fieldErrors.message} />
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
            SUBMITTING...
          </>
        ) : (
          <>
            REQUEST FREE CONSULTATION <i className="ri-calendar-check-line ml-2"></i>
          </>
        )}
      </button>
    </form>
  );
}
