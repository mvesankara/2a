export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export function setToken(token: string, rememberMe = true) {
  localStorage.setItem("token", token);
  const maxAge = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24; // 30 jours ou 1 jour
  document.cookie = `token=${token}; path=/; max-age=${maxAge}; samesite=lax`;
}

export function clearToken() {
  localStorage.removeItem("token");
  document.cookie = "token=; path=/; max-age=0";
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string> ?? {}),
  };

  const res = await fetch(`/api${path}`, { ...options, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Erreur ${res.status}`);
  }

  return res.json() as Promise<T>;
}

// Auth
export const authApi = {
  register: (email: string, password: string) =>
    request<{ token: string; user: { id: string; email: string }; profile: Profile }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  login: (identifier: string, password: string, rememberMe = false) =>
    request<{ token: string; user: { id: string; email: string }; profile: Profile }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password, rememberMe }),
    }),

  me: () =>
    request<{ id: string; email: string; profile: Profile }>("/auth/me"),

  resetPassword: (email: string) =>
    request<{ message: string }>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ message: string }>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};

// Profile
export const profileApi = {
  get: () => request<Profile>("/profile"),

  update: (data: Partial<ProfileUpdate>) =>
    request<Profile>("/profile", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  uploadAvatar: async (file: File): Promise<{ avatarUrl: string }> => {
    const token = getToken();
    const form = new FormData();
    form.append("avatar", file);

    const res = await fetch("/api/profile/avatar", {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error ?? `Erreur ${res.status}`);
    }
    return res.json();
  },
};

// Types
export interface Profile {
  id: string;
  userId: string;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
  email: string | null;
  avatarUrl: string | null;
  city: string | null;
  country: string | null;
  address: string | null;
  personalDescription: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  phone: string | null;
  profession: string | null;
  organization: string | null;
  role: string | null;
  status: string;
  isEmailVerified: boolean;
  skills: string[];
  interests: string[];
  associationContribution: string | null;
  membershipType: string | null;
  membershipExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileUpdate {
  firstName: string;
  lastName: string;
  city: string;
  country: string;
  address: string;
  personalDescription: string;
  skills: string[];
  associationContribution: string;
  phone: string;
  gender: string;
  motivation: string;
  dateOfBirth: string | null;
  profession: string;
  organization: string;
  interests: string[];
  membershipType: string;
  membershipExpiresAt: string | null;
}

// Tasks
export interface TaskItem {
  id: string;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "paused" | "done" | "review";
  dueDate: string | null;
  priority: string | null;
  projectId: string | null;
  project: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export const taskApi = {
  list: () => request<TaskItem[]>("/tasks"),

  create: (data: { title: string; description?: string; dueDate?: string; projectId?: string; priority?: string }) =>
    request<TaskItem>("/tasks", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<{ title: string; status: TaskItem["status"]; dueDate: string | null; priority: string }>) =>
    request<TaskItem>(`/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    request<{ success: boolean }>(`/tasks/${id}`, { method: "DELETE" }),
};

// Projects
export const projectApi = {
  create: (data: Partial<ProjectCreate>) =>
    request<ProjectItem>("/projects", { method: "POST", body: JSON.stringify(data) }),

  update: (id: string, data: Partial<ProjectCreate>) =>
    request<ProjectItem>(`/projects/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

  uploadImage: async (id: string, file: File): Promise<{ imageUrl: string }> => {
    const token = getToken();
    const form = new FormData();
    form.append("image", file);
    const res = await fetch(`/api/projects/${id}/image`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error ?? `Erreur ${res.status}`);
    }
    return res.json();
  },
};

export interface ProjectCreate {
  name: string;
  category: string;
  city: string;
  country: string;
  shortDescription: string;
  problemStatement: string;
  startDate: string | null;
  estimatedDuration: string;
  objectives: string;
  plannedActivities: string;
  targetBeneficiaries: string;
  successIndicators: string;
  budget: string;
  budgetSources: string;
  humanResources: string;
  materialResources: string;
  isPublished: boolean;
  status: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  category: string | null;
  city: string | null;
  country: string | null;
  shortDescription: string | null;
  problemStatement: string | null;
  estimatedDuration: string | null;
  objectives: string | null;
  plannedActivities: string | null;
  targetBeneficiaries: string | null;
  successIndicators: string | null;
  budget: number | null;
  budgetSources: string | null;
  humanResources: string | null;
  materialResources: string | null;
  imageUrl: string | null;
  isPublished: boolean;
  status: string;
  progress: number;
  startDate: string | null;
  createdAt: string | null;
}

// Events
export interface EventScheduleInput {
  startTime: string;
  endTime: string | null;
  title: string;
}

export interface EventCreate {
  title: string;
  description: string;
  location: string;
  category: string;
  format: "presentiel" | "virtuel" | "hybride";
  startDate: string;
  endDate: string;
  capacity: number | null;
  isFeatured: boolean;
  visibility: "public" | "membres" | "prive";
  allowRegistrations: boolean;
  isPublished: boolean;
  notifyMembers: boolean;
  schedule: EventScheduleInput[];
}

export interface EventItem {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  category: string | null;
  format: string | null;
  imageUrl: string | null;
  startDate: string;
  endDate: string | null;
  capacity: number | null;
  isFeatured: boolean;
  visibility: string;
  allowRegistrations: boolean;
  isPublished: boolean;
}

export const eventApi = {
  create: (data: Partial<EventCreate>) =>
    request<EventItem>("/events", { method: "POST", body: JSON.stringify(data) }),

  uploadImage: async (id: string, file: File): Promise<{ imageUrl: string }> => {
    const token = getToken();
    const form = new FormData();
    form.append("image", file);
    const res = await fetch(`/api/events/${id}/image`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error ?? `Erreur ${res.status}`);
    }
    return res.json();
  },
};
