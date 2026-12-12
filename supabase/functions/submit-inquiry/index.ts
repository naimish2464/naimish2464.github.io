import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface InquiryRequest {
  form_source: 'contact' | 'consultation';
  full_name?: string;
  email: string;
  company_name?: string;
  service?: string;
  budget_range?: string;
  timeline?: string;
  message?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  turnstile_token?: string;
  website?: string;
  inquiry_id?: string;
  notify_only?: boolean;
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

const CONTACT_BUDGET_OPTIONS = ['<$500', '$500-$1000', '$1000-$2500', '$2500+'];
const CONSULTATION_SERVICE_OPTIONS = [
  'Business Websites',
  'Web Apps & SaaS Development',
  'AI Automation & LLM Solutions',
  'API Integration',
  'Other',
];
const CONSULTATION_BUDGET_OPTIONS = ['<$500', '$500-$1000', '$1000-$2500', '$2500+', 'Not sure yet'];
const CONSULTATION_TIMELINE_OPTIONS = [
  'ASAP (within 2 weeks)',
  '1 month',
  '2-3 months',
  '3+ months',
  'Flexible',
];

function isValidEmail(email: string) {
  const normalized = email.trim().toLowerCase();
  if (!normalized || normalized.length > 254 || /\s/.test(normalized)) {
    return false;
  }

  const parts = normalized.split('@');
  if (parts.length !== 2) {
    return false;
  }

  const [local, domain] = parts;
  if (!local || !domain || local.length > 64) {
    return false;
  }

  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return false;
  }

  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)) {
    return false;
  }

  const labels = domain.split('.');
  if (labels.length < 2) {
    return false;
  }

  if (labels.some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) {
    return false;
  }

  return /^[a-z]{2,}$/i.test(labels[labels.length - 1]);
}

function isValidName(name: string) {
  const normalized = name.trim().replace(/\s+/g, ' ');
  return normalized.length >= 2 && normalized.length <= 80 && /^[\p{L}][\p{L}\p{M} .'-]*$/u.test(normalized);
}

async function verifyTurnstile(token: string, remoteIp?: string) {
  const secret = Deno.env.get('TURNSTILE_SECRET_KEY');
  if (!secret) {
    return true;
  }

  const formData = new FormData();
  formData.append('secret', secret);
  formData.append('response', token);
  if (remoteIp) {
    formData.append('remoteip', remoteIp);
  }

  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: formData,
  });

  const result = await response.json();
  return Boolean(result.success);
}

async function sendNotificationEmail(payload: InquiryRequest, inquiryId: string) {
  const resendApiKey = Deno.env.get('RESEND_API_KEY');
  const notificationEmail = Deno.env.get('NOTIFICATION_EMAIL') ?? 'contact.nymiss@gmail.com';

  if (!resendApiKey) {
    console.warn('RESEND_API_KEY is not configured. Skipping email notification.');
    return;
  }

  const formLabel = payload.form_source === 'consultation' ? 'Consultation Request' : 'Contact Form';
  const detailRows = [
    ['Form', formLabel],
    ['Name', payload.full_name ?? '—'],
    ['Email', payload.email],
    ['Company', payload.company_name ?? '—'],
    ['Service', payload.service ?? '—'],
    ['Budget', payload.budget_range ?? '—'],
    ['Timeline', payload.timeline ?? '—'],
    ['Message', payload.message ?? '—'],
    ['UTM Source', payload.utm_source ?? '—'],
    ['UTM Medium', payload.utm_medium ?? '—'],
    ['UTM Campaign', payload.utm_campaign ?? '—'],
    ['Inquiry ID', inquiryId],
  ];

  const html = `
    <h2>New ${formLabel}</h2>
    <table cellpadding="6" cellspacing="0" border="1" style="border-collapse:collapse;">
      ${detailRows
        .map(
          ([label, value]) =>
            `<tr><td><strong>${label}</strong></td><td>${String(value).replace(/</g, '&lt;')}</td></tr>`
        )
        .join('')}
    </table>
  `;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'Portfolio <onboarding@resend.dev>',
      to: [notificationEmail],
      subject: `New ${formLabel} from ${payload.full_name ?? payload.email}`,
      html,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Resend email failed:', errorText);
  }
}

function validatePayload(payload: InquiryRequest) {
  if (!payload.form_source || !['contact', 'consultation'].includes(payload.form_source)) {
    return 'Invalid form source.';
  }

  if (!payload.full_name || !isValidName(payload.full_name)) {
    return 'Please enter a valid name.';
  }

  if (!payload.email || !isValidEmail(payload.email)) {
    return 'Please enter a valid email address.';
  }

  const companyName = payload.company_name?.trim() ?? '';
  if (companyName.length > 120) {
    return 'Company name must be 120 characters or fewer.';
  }

  const message = payload.message?.trim() ?? '';

  if (payload.form_source === 'contact') {
    if (message.length < 10) {
      return 'Please write a message of at least 10 characters.';
    }

    if (message.length > 500) {
      return 'Message must be 500 characters or fewer.';
    }

    const budget = payload.budget_range?.trim() ?? '';
    if (budget && !CONTACT_BUDGET_OPTIONS.includes(budget)) {
      return 'Please choose one of the listed budget options.';
    }
  }

  if (payload.form_source === 'consultation') {
    if (!payload.service || !CONSULTATION_SERVICE_OPTIONS.includes(payload.service.trim())) {
      return 'Please select a service.';
    }

    if (!payload.budget_range || !CONSULTATION_BUDGET_OPTIONS.includes(payload.budget_range.trim())) {
      return 'Please select a budget range.';
    }

    if (!payload.timeline || !CONSULTATION_TIMELINE_OPTIONS.includes(payload.timeline.trim())) {
      return 'Please select an expected timeline.';
    }

    if (message.length < 20) {
      return 'Please describe the project in at least 20 characters.';
    }

    if (message.length > 2000) {
      return 'Project description must be 2000 characters or fewer.';
    }
  }

  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const payload = (await req.json()) as InquiryRequest;

    if (payload.website) {
      return jsonResponse({ success: true });
    }

    const validationError = validatePayload(payload);
    if (validationError) {
      return jsonResponse({ error: validationError }, 400);
    }

    const remoteIp =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      req.headers.get('cf-connecting-ip') ??
      undefined;

    const turnstileRequired = Boolean(Deno.env.get('TURNSTILE_SECRET_KEY'));
    if (turnstileRequired) {
      if (!payload.turnstile_token) {
        return jsonResponse({ error: 'Security verification failed. Please try again.' }, 400);
      }

      const isHuman = await verifyTurnstile(payload.turnstile_token, remoteIp);
      if (!isHuman) {
        return jsonResponse({ error: 'Security verification failed. Please try again.' }, 400);
      }
    }

    // Notification-only path: inquiry already saved from the browser via RLS.
    if (payload.notify_only) {
      if (!payload.inquiry_id) {
        return jsonResponse({ error: 'Missing inquiry id for notification.' }, 400);
      }

      await sendNotificationEmail(payload, payload.inquiry_id);
      return jsonResponse({ success: true, id: payload.inquiry_id });
    }

    // Legacy path: insert from Edge Function (kept for backwards compatibility).
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Server configuration error.' }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const metadata = {
      user_agent: req.headers.get('user-agent') ?? null,
      ip: remoteIp ?? null,
      referer: req.headers.get('referer') ?? null,
    };

    const { data, error } = await supabase
      .from('inquiries')
      .insert({
        form_source: payload.form_source,
        full_name: payload.full_name?.trim().replace(/\s+/g, ' ') || null,
        email: payload.email.trim().toLowerCase(),
        phone: null,
        company_name: payload.company_name?.trim() || null,
        service: payload.service?.trim() || null,
        budget_range: payload.budget_range?.trim() || null,
        timeline: payload.timeline?.trim() || null,
        message: payload.message?.trim() || null,
        utm_source: payload.utm_source?.trim() || null,
        utm_medium: payload.utm_medium?.trim() || null,
        utm_campaign: payload.utm_campaign?.trim() || null,
        metadata,
        status: 'new',
      })
      .select('id')
      .single();

    if (error) {
      console.error('Supabase insert error:', error);
      return jsonResponse({ error: 'Unable to save your inquiry. Please try again.' }, 500);
    }

    await sendNotificationEmail(payload, data.id);

    return jsonResponse({ success: true, id: data.id });
  } catch (error) {
    console.error('submit-inquiry error:', error);
    return jsonResponse({ error: 'Unexpected server error.' }, 500);
  }
});
