// Mantiene exactamente las condiciones previas de habilitación. No activa correo.
export function claimsSettings() {
  const provider = {
    name: process.env.CLAIMS_PROVIDER_NAME?.trim() ?? '', ruc: process.env.CLAIMS_PROVIDER_RUC?.trim() ?? '',
    address: process.env.CLAIMS_PROVIDER_ADDRESS?.trim() ?? '', privacyContact: process.env.CLAIMS_PRIVACY_EMAIL?.trim() ?? '',
    privacyNotice: process.env.CLAIMS_PRIVACY_NOTICE?.trim() ?? '',
  }
  const ready = Boolean(provider.name && /^\d{11}$/.test(provider.ruc) && provider.address && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(provider.privacyContact) && provider.privacyNotice
    && process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.RESEND_API_KEY && process.env.CLAIMS_EMAIL_FROM)
  return { provider, ready }
}
