import { createFileRoute } from '@tanstack/react-router';

import { RegisterPage } from '@pages/register';

export const Route = createFileRoute('/_guest/register')({
  component: RegisterPage,
});
