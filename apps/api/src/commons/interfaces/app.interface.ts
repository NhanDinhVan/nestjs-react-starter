export interface HealthResponse {
  status: 'ok';
}

export interface MailJobData<Data = unknown> {
  to: string;
  data: Data;
}
