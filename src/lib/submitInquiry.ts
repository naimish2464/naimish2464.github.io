import { profile } from '../data/profile';
import { getInquiryHeaders } from './supabase';
import type { InquiryPayload, InquirySubmitResult } from '../types/inquiry';

function getSupabaseConfig() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  return { url, anonKey };
}

function openInquiryEmail(payload: InquiryPayload) {
  const isConsultation = payload.form_source === 'consultation';
  const subject = isConsultation
    ? `Consultation request from ${payload.full_name || payload.email}`
    : `Project inquiry from ${payload.full_name || payload.email}`;

  const lines = [
    `Name: ${payload.full_name || '-'}`,
    `Email: ${payload.email}`,
    payload.company_name ? `Company: ${payload.company_name}` : null,
    payload.service ? `Service: ${payload.service}` : null,
    payload.budget_range ? `Budget: ${payload.budget_range}` : null,
    payload.timeline ? `Timeline: ${payload.timeline}` : null,
    '',
    payload.message || '',
  ].filter((line): line is string => line !== null);

  const link = document.createElement('a');
  link.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function submitInquiry(
  payload: InquiryPayload
): Promise<InquirySubmitResult> {
  const config = getSupabaseConfig();

  // GitHub Pages builds without Supabase env vars cannot call the inquiry API.
  // Fall back to email so a visitor can still send the request.
  if (!config) {
    openInquiryEmail(payload);
    return { success: true, method: 'mailto' };
  }

  let response: Response;

  try {
    response = await fetch(`${config.url}/functions/v1/submit-inquiry`, {
      method: 'POST',
      headers: getInquiryHeaders(),
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Form submission is not authorized. Please try again later.');
    }

    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Unable to submit your request. Please try again.'
    );
  }

  const result = data as InquirySubmitResult;
  if (!result.success) {
    throw new Error('Unable to submit your request. Please try again.');
  }

  return { ...result, method: 'api' };
}
