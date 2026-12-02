import { API_URL } from '@/lib/api';

// Uploads are served by the API host under a relative path.
export function photoUrl(url: string): string {
  return url.startsWith('/') ? `${API_URL}${url}` : url;
}
