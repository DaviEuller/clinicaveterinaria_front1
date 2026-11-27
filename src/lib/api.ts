const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('vetcare_token')
  const headers = new Headers(options.headers)

  if (options.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_URL}${path}`, { ...options, headers })

  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(data?.message ?? 'Não foi possível concluir a operação')
  }

  return data as T
}

export type LoginResponse = {
  accessToken: string
  user: { id: number; nome: string; email: string }
}

export type UserResponse = { id: number; nome: string; email: string }
export type Tutor = { id: number; nome: string; cpf: string }
export type Pet = { id: number; nome: string; especie: string; tutorId: number }
export type Agendamento = {
  id: number
  dataAgendamento: string
  tutorId: number
  petId: number
}

export const api = {
  login: (email: string, senha: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, senha }),
    }),

  register: (nome: string, email: string, senha: string) =>
    request<UserResponse>('/users', {
      method: 'POST',
      body: JSON.stringify({ nome, email, senha }),
    }),

  getTutores: () => request<Tutor[]>('/tutores'),
  createTutor: (data: Omit<Tutor, 'id'>) =>
    request<Tutor>('/tutores', { method: 'POST', body: JSON.stringify(data) }),
  updateTutor: (id: number, data: Partial<Omit<Tutor, 'id'>>) =>
    request<Tutor>(`/tutores/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteTutor: (id: number) => request<void>(`/tutores/${id}`, { method: 'DELETE' }),

  getPets: () => request<Pet[]>('/pets'),
  createPet: (data: Omit<Pet, 'id'>) =>
    request<Pet>('/pets', { method: 'POST', body: JSON.stringify(data) }),
  updatePet: (id: number, data: Partial<Omit<Pet, 'id'>>) =>
    request<Pet>(`/pets/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deletePet: (id: number) => request<void>(`/pets/${id}`, { method: 'DELETE' }),

  getAgendamentos: () => request<Agendamento[]>('/agendamentos'),
  createAgendamento: (data: Omit<Agendamento, 'id'>) =>
    request<Agendamento>('/agendamentos', { method: 'POST', body: JSON.stringify(data) }),
  updateAgendamento: (id: number, data: Partial<Omit<Agendamento, 'id'>>) =>
    request<Agendamento>(`/agendamentos/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteAgendamento: (id: number) =>
    request<void>(`/agendamentos/${id}`, { method: 'DELETE' }),
}
