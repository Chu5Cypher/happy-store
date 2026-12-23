export function getSmtpPassword(env) {
  const password = env.SMTP_PASSWORD?.trim() || '';
  return env.SMTP_HOST?.trim().toLowerCase() === 'smtp.gmail.com'
    ? password.replace(/\s+/g, '')
    : password;
}

export function isSmtpConfigured(env) {
  return Boolean(
    env.SMTP_HOST?.trim() &&
      env.SMTP_PORT &&
      env.SMTP_USER?.trim() &&
      getSmtpPassword(env) &&
      env.SMTP_FROM?.trim()
  );
}

export function createSmtpTransportOptions(env) {
  return {
    host: env.SMTP_HOST.trim(),
    port: Number(env.SMTP_PORT),
    secure: env.SMTP_SECURE === 'true',
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
      user: env.SMTP_USER.trim(),
      pass: getSmtpPassword(env),
    },
  };
}
