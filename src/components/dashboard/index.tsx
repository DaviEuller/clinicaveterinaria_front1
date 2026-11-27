import { useEffect, useState, type FormEvent } from "react"
import {
  Calendar as CalendarIcon,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Dog,
  LogOut,
  PawPrint,
  UserRound,
  XCircle,
} from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import BottomUpLetters from "@/components/smoothui/bottom-up-letters"
import FloatingNavbar, {
  type FloatingNavbarItem,
} from "@/components/smoothui/floating-navbar"
import SmoothButton from "@/components/smoothui/smooth-button"
import Input from "@/components/smoothui/input"
import Calendar from "@/components/smoothui/calendar"
import Badge from "@/components/smoothui/badge"
import { api, type Tutor } from "@/lib/api"

type DashboardProps = {
  customerName: string
  customerEmail: string
  onSignOut: () => void
}

type Pet = {
  ageYears: number
  id: number
  name: string
  species: string
  tutorId: number
}

type AppointmentStatus = "scheduled" | "completed" | "postponed" | "canceled"

type Appointment = {
  id: number
  date: string
  petId: number
  reason: string
  status: AppointmentStatus
  time: string
}

const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  scheduled: "Agendada",
  completed: "Concluída",
  postponed: "Adiada",
  canceled: "Cancelada",
}

const APPOINTMENT_STATUS_VARIANT: Record<AppointmentStatus, "outline" | "success" | "warning" | "destructive"> = {
  scheduled: "outline",
  completed: "success",
  postponed: "warning",
  canceled: "destructive",
}

const navigationItems: FloatingNavbarItem[] = [
  { icon: <CalendarDays size={15} />, id: "inicio", label: "Início" },
  { icon: <UserRound size={15} />, id: "tutores", label: "Tutores" },
  { icon: <PawPrint size={15} />, id: "pets", label: "Pets" },
  { icon: <CalendarIcon size={15} />, id: "agenda", label: "Consultas" },
]

function toDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00`))
}

function getInitialAppointments(): Appointment[] {
  const nextDate = new Date()
  nextDate.setDate(nextDate.getDate() + 6)
  const previousDate = new Date()
  previousDate.setDate(previousDate.getDate() - 70)

  return [

  ]
}

export default function Dashboard({ customerName, customerEmail, onSignOut }: DashboardProps) {
  const [activeSection, setActiveSection] = useState("inicio")
  const [pets, setPets] = useState<Pet[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>(getInitialAppointments)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>()
  const [selectedPetId, setSelectedPetId] = useState(1)
  const [selectedTutorId, setSelectedTutorId] = useState(0)
  const [appointmentTime, setAppointmentTime] = useState("09:30")
  const [appointmentReason, setAppointmentReason] = useState("Consulta de rotina")
  const [editingAppointmentId, setEditingAppointmentId] = useState<number | null>(null)
  const [notice, setNotice] = useState("")
  const [tutores, setTutores] = useState<Tutor[]>([])
  const [cpfInput, setCpfInput] = useState("")
  const [tutorName, setTutorName] = useState("")
  const [tutorCpf, setTutorCpf] = useState("")
  const [petName, setPetName] = useState("")
  const [petSpecies, setPetSpecies] = useState("")
  const [petTutorId, setPetTutorId] = useState(0)

  useEffect(() => {
    let active = true

    Promise.all([
      api.getTutores(),
      api.getPets(),
      api.getAgendamentos(),
    ]).then(([tutoresData, petsData, agendamentosData]) => {
      if (!active) return

      setTutores(tutoresData)
      setPets(petsData.map((pet) => ({
        id: pet.id,
        name: pet.nome,
        species: pet.especie,
        ageYears: 0,
        tutorId: pet.tutorId,
      })))
      setAppointments(agendamentosData.map((agendamento) => {
        const date = new Date(agendamento.dataAgendamento)
        const pad = (value: number) => String(value).padStart(2, '0')

        return {
          id: agendamento.id,
          date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
          petId: agendamento.petId,
          reason: 'Consulta veterinária',
          status: 'scheduled' as AppointmentStatus,
          time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
        }
      }))
      setSelectedPetId(petsData[0]?.id ?? 0)
    }).catch((error) => {
      if (active) setNotice(error instanceof Error ? error.message : 'Não foi possível carregar os dados.')
    })

    return () => {
      active = false
    }
  }, [])

  const tutorAtual = tutores.find((tutor) => tutor.nome === customerName) ?? tutores[0]

  function maskCpf(cpf: string) {
    const digits = cpf.replace(/\D/g, "")
    if (digits.length !== 11) return "CPF não informado"
    return `***.***.${digits.slice(7, 9)}-${digits.slice(9)}`
  }

  const shouldReduceMotion = useReducedMotion()
  const firstName = customerName.trim().split(/\s+/)[0] || "Tutor"
  const initials = customerName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase("pt-BR"))
    .join("") || "T"
  const sortedAppointments = [...appointments].sort((first, second) =>
    `${first.date} ${first.time}`.localeCompare(`${second.date} ${second.time}`)
  )

  async function saveAppointment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedDate || pets.length === 0) {
      setNotice("Selecione uma data e um pet.")
      return
    }

    if (!tutorAtual) {
      setNotice("Adicione o CPF antes de criar um agendamento.")
      return
    }

    if (selectedTutorId === 0) {
      setNotice("Selecione o tutor da consulta.")
      return
    }

    const dataAgendamento = `${toDateInputValue(selectedDate)}T${appointmentTime}:00`

    try {
      if (editingAppointmentId !== null) {
        const updated = await api.updateAgendamento(editingAppointmentId, {
          dataAgendamento,
          petId: selectedPetId,
          tutorId: selectedTutorId,
        })

        const date = new Date(updated.dataAgendamento)
        const pad = (value: number) => String(value).padStart(2, '0')
        setAppointments((current) => current.map((appointment) =>
          appointment.id === editingAppointmentId
            ? {
                ...appointment,
                date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
                petId: updated.petId,
                time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
              }
            : appointment,
        ))
        setEditingAppointmentId(null)
        setNotice("Agendamento atualizado no banco de dados.")
        return
      }

      const created = await api.createAgendamento({
        dataAgendamento,
        petId: selectedPetId,
        tutorId: selectedTutorId,
      })

      const date = new Date(created.dataAgendamento)
      const pad = (value: number) => String(value).padStart(2, '0')
      setAppointments((current) => [...current, {
        id: created.id,
        date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
        petId: created.petId,
        reason: appointmentReason,
        status: 'scheduled',
        time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
      }])
      setNotice("Agendamento criado no banco de dados.")
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível salvar o agendamento.")
    }
  }

  const petNameById = (petId: number) => pets.find((pet) => pet.id === petId)?.name ?? "Pet"

  function editAppointment(appointment: Appointment) {
    setEditingAppointmentId(appointment.id)
    setSelectedDate(new Date(`${appointment.date}T12:00:00`))
    setSelectedPetId(appointment.petId)
    setAppointmentTime(appointment.time)
    setAppointmentReason(appointment.reason)
  }

  async function updateAppointmentStatus(appointmentId: number, status: AppointmentStatus) {
    if (status === "canceled") {
      try {
        await api.deleteAgendamento(appointmentId)
        setAppointments((currentAppointments) =>
          currentAppointments.filter((appointment) => appointment.id !== appointmentId),
        )
        setNotice("Agendamento cancelado e removido do banco de dados.")
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Não foi possível cancelar o agendamento.")
      }
      return
    }

    setAppointments((currentAppointments) => currentAppointments.map((appointment) =>
      appointment.id === appointmentId ? { ...appointment, status } : appointment,
    ))
    setNotice(`Consulta marcada como ${APPOINTMENT_STATUS_LABEL[status].toLocaleLowerCase("pt-BR")}.`)
  }

  function formatCpfInput(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 11)
    return digits
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2")
  }

  async function saveCpf(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const digits = cpfInput.replace(/\D/g, "")
    if (digits.length !== 11) {
      setNotice("Informe um CPF válido com 11 dígitos.")
      return
    }

    try {
      const tutor = tutorAtual
        ? await api.updateTutor(tutorAtual.id, { nome: customerName, cpf: digits })
        : await api.createTutor({ nome: customerName, cpf: digits })

      setTutores((current) => {
        const exists = current.some((item) => item.id === tutor.id)
        return exists
          ? current.map((item) => item.id === tutor.id ? tutor : item)
          : [...current, tutor]
      })
      setCpfInput("")
      setNotice("CPF salvo com sucesso.")
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível salvar o CPF.")
    }
  }

  async function saveTutor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nome = tutorName.trim()
    const cpf = tutorCpf.replace(/\D/g, "")

    if (!nome || cpf.length !== 11) {
      setNotice("Informe nome e CPF válido com 11 dígitos.")
      return
    }

    try {
      const tutor = await api.createTutor({ nome, cpf })
      setTutores((current) => [...current, tutor])
      setTutorName("")
      setTutorCpf("")
      setNotice("Tutor salvo no sistema.")
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível salvar o tutor.")
    }
  }

  async function savePet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!petName.trim() || !petSpecies.trim() || petTutorId === 0) {
      setNotice("Informe nome, espécie e tutor do pet.")
      return
    }

    try {
      const pet = await api.createPet({
        nome: petName.trim(),
        especie: petSpecies.trim(),
        tutorId: petTutorId,
      })

      setPets((current) => [...current, {
        id: pet.id,
        name: pet.nome,
        species: pet.especie,
        ageYears: 0,
        tutorId: petTutorId,
      }])
      setSelectedPetId(pet.id)
      setPetName("")
      setPetSpecies("")
      setNotice("Pet salvo no sistema.")
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível salvar o pet.")
    }
  }

  return (
    <div className="relative min-h-svh bg-white text-neutral-950">
      <FloatingNavbar
        actions={
          <SmoothButton
            aria-label="Sair da conta"
            className="text-neutral-600 hover:text-blue-700"
            onClick={onSignOut}
            size="icon-sm"
            title="Sair da conta"
            type="button"
            variant="ghost"
          >
            <LogOut size={16} />
          </SmoothButton>
        }
        activeId={activeSection}
        className="!fixed !top-3 !max-w-[calc(100vw-1rem)] gap-0.5 border-neutral-200 bg-white/95 px-1.5 sm:gap-1 sm:px-3"
        hideOnScroll={false}
        items={navigationItems}
        logo={
          <span className="hidden size-8 place-items-center rounded-full bg-blue-50 text-blue-700 sm:grid">
            <PawPrint size={17} />
          </span>
        }
        onActiveChange={setActiveSection}
      />

      <main className="mx-auto max-w-6xl px-5 pt-24 pb-16 sm:px-8 lg:px-10">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
            key={activeSection}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: "easeOut" }}
          >
        {activeSection === "inicio" ? <>
        <section id="inicio" className="scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-5 border-b border-neutral-200 pb-7">
            <div>
              <p className="mb-2 text-xs font-semibold text-blue-700">PAINEL DO TUTOR</p>
              <h1 className="text-3xl font-semibold sm:text-4xl">
                <BottomUpLetters className="inline-block" delay={80} stagger={35}>
                  {`Olá, ${firstName}!`}
                </BottomUpLetters>
              </h1>
              <p className="mt-2 text-sm text-neutral-600">
                Veja como estão os cuidados do seu pet.
              </p>
            </div>

            <div className="flex items-center gap-3 pb-1">
              <span className="grid size-10 place-items-center rounded-full bg-neutral-100 text-sm font-semibold text-neutral-800">
                {initials}
              </span>
              <div>
                <p className="text-sm font-medium">{customerName}</p>
                <p className="text-xs text-neutral-500">Tutor(a)</p>
              </div>
            </div>
          </div>
        </section>

        <section className="scroll-mt-24 py-8 sm:py-10">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="mb-1 text-xs font-semibold text-blue-700">CONSULTAS</p>
              <h2 className="text-xl font-semibold">Agendamentos</h2>
            </div>
            <span className="text-xs text-neutral-500">Próximos e anteriores</span>
          </div>

          <div className="divide-y divide-neutral-200 border-y border-neutral-200">
            {sortedAppointments.map((appointment) => {
              const isPast = new Date(`${appointment.date}T23:59:59`) < new Date()
              return (
                <article className="flex flex-wrap items-center gap-4 py-5 sm:gap-6" key={appointment.id}>
                  <div className={`grid size-12 shrink-0 place-items-center rounded-lg text-center ${isPast ? "border border-neutral-200" : "bg-neutral-100"}`}>
                    <span className="text-[11px] font-medium leading-4 text-neutral-600">{new Date(`${appointment.date}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold">{appointment.reason}</h3>
                    <p className="mt-1 text-sm text-neutral-600">{petNameById(appointment.petId)} · {customerName}</p>
                  </div>
                  <p className="flex items-center gap-1.5 text-sm text-neutral-600">
                    <Clock3 size={15} className="text-neutral-400" /> {appointment.time}
                  </p>
                  <Badge className={appointment.status === "scheduled" ? "border-blue-200 bg-blue-50 text-blue-800" : ""} variant={APPOINTMENT_STATUS_VARIANT[appointment.status]}>
                    {APPOINTMENT_STATUS_LABEL[appointment.status]}
                  </Badge>
                </article>
              )
            })}
          </div>

          <p className="mt-5 flex items-center gap-2 text-xs text-neutral-500">
            <Dog size={15} className="text-blue-700" />
            Informações demonstrativas. Os dados reais serão carregados após a integração do sistema.
          </p>
        </section>
        </> : null}

        {activeSection === "conta" ? (
          <section aria-labelledby="account-title" className="max-w-3xl">
            <p className="mb-2 text-xs font-semibold text-blue-700">SEUS DADOS</p>
            <h1 className="text-3xl font-semibold" id="account-title">Minha conta</h1>
            <p className="mt-2 text-sm text-neutral-600">Informações do tutor e consultas vinculadas aos pets.</p>

            <div className="mt-8 border-y border-neutral-200">
              <div className="grid gap-1 border-b border-neutral-200 py-5 sm:grid-cols-[180px_1fr] sm:gap-6">
                <span className="text-sm text-neutral-500">Nome completo</span>
                <span className="text-sm font-medium">{customerName}</span>
              </div>
              <div className="grid gap-1 border-b border-neutral-200 py-5 sm:grid-cols-[180px_1fr] sm:gap-6">
                <span className="text-sm text-neutral-500">E-mail</span>
                <span className="break-all text-sm font-medium">{customerEmail || "E-mail não informado"}</span>
              </div>
              <div className="grid gap-3 border-b border-neutral-200 py-5 sm:grid-cols-[180px_1fr] sm:gap-6">
                <span className="text-sm text-neutral-500">CPF</span>
                <form className="flex flex-wrap items-center gap-2" onSubmit={saveCpf}>
                  <Input
                    className="!h-10 max-w-[220px] rounded-lg border-neutral-300"
                    inputMode="numeric"
                    name="cpf"
                    onChange={(event) => setCpfInput(formatCpfInput(event.target.value))}
                    placeholder="000.000.000-00"
                    required
                    value={cpfInput}
                  />
                  <SmoothButton className="h-10 rounded-lg" color="neutral" type="submit" variant="solid">
                    {tutorAtual ? "Atualizar CPF" : "Adicionar CPF"}
                  </SmoothButton>
                </form>
                {tutorAtual?.cpf ? (
                  <span className="text-xs text-neutral-500 sm:col-start-2">
                    CPF atual: {maskCpf(tutorAtual.cpf)}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="mt-10">
              <div className="mb-4 flex items-end justify-between gap-4">
                <div>
                  <p className="mb-1 text-xs font-semibold text-blue-700">PERFIS VINCULADOS</p>
                  <h2 className="text-xl font-semibold">Seus pets</h2>
                </div>
                <div />
              </div>
              <div className="divide-y divide-neutral-200 border-y border-neutral-200">
                {pets.map((pet) => (
                  <div className="flex items-center gap-3 py-4" key={pet.id}>
                    <span className="grid size-10 place-items-center rounded-full bg-neutral-100 text-neutral-700"><PawPrint size={18} /></span>
                    <span><span className="block text-sm font-medium">{pet.name}</span><span className="mt-0.5 block text-xs text-neutral-500">{pet.species} · {pet.ageYears} {pet.ageYears === 1 ? "ano" : "anos"}</span></span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {activeSection === "agenda" ? (
          <section aria-labelledby="agenda-title">
            <p className="mb-2 text-xs font-semibold text-blue-700">CONSULTAS VETERINÁRIAS</p>
            <h1 className="text-3xl font-semibold" id="agenda-title">Consultas</h1>
            <p className="mt-2 text-sm text-neutral-600">Escolha uma data, horário e o pet vinculado para agendar uma consulta.</p>

            <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(280px,.8fr)_minmax(0,1.2fr)]">
              <form className="space-y-5" onSubmit={saveAppointment}>
                <div className="rounded-lg border border-neutral-200 bg-white p-2">
                  <Calendar mode="single" onSelect={setSelectedDate} selected={selectedDate} />
                </div>
                <label className="block space-y-2 text-sm font-medium" htmlFor="appointment-tutor">Tutor
                  <select className="h-11 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm" id="appointment-tutor" onChange={(event) => { setSelectedTutorId(Number(event.target.value)); setSelectedPetId(0) }} required value={selectedTutorId}>
                    <option value={0}>Selecione um tutor</option>
                    {tutores.map((tutor) => <option key={tutor.id} value={tutor.id}>{tutor.nome}</option>)}
                  </select>
                </label>
                <label className="block space-y-2 text-sm font-medium" htmlFor="appointment-pet">Pet
                  <select className="h-11 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm" id="appointment-pet" onChange={(event) => setSelectedPetId(Number(event.target.value))} required value={selectedPetId}>
                    <option value={0}>Selecione um pet</option>
                    {pets.filter((pet) => selectedTutorId === 0 || pet.tutorId === selectedTutorId).map((pet) => <option key={pet.id} value={pet.id}>{pet.name}</option>)}
                  </select>
                </label>
                <label className="block space-y-2 text-sm font-medium" htmlFor="appointment-reason">Motivo da consulta
                  <select className="h-11 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm outline-none focus-visible:border-blue-600 focus-visible:ring-[3px] focus-visible:ring-blue-600/20" id="appointment-reason" onChange={(event) => setAppointmentReason(event.target.value)} required value={appointmentReason}>
                    <option>Consulta de rotina</option>
                    <option>Vacinação</option>
                    <option>Retorno</option>
                    <option>Exames</option>
                    <option>Atendimento de urgência</option>
                    <option>Outro</option>
                  </select>
                </label>
                <label className="block space-y-2 text-sm font-medium" htmlFor="appointment-time">Horário<Input className="h-11 rounded-lg border-neutral-300 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400 disabled:opacity-100" disabled={!selectedDate} id="appointment-time" onChange={(event) => setAppointmentTime(event.target.value)} required type="time" value={appointmentTime} /></label>
                <SmoothButton className="h-11 w-full rounded-lg" color="neutral" suffix={<CalendarIcon size={16} />} type="submit" variant="solid">{editingAppointmentId === null ? "Solicitar agendamento" : "Salvar alterações"}</SmoothButton>
                {editingAppointmentId !== null ? <button className="w-full text-sm text-neutral-500 hover:text-neutral-900" onClick={() => setEditingAppointmentId(null)} type="button">Cancelar edição</button> : null}
                {selectedDate ? <p className="text-xs text-neutral-500">Data escolhida: {formatDate(toDateInputValue(selectedDate))}</p> : null}
              </form>

              <div>
                    <div className="mb-4"><h2 className="text-xl font-semibold">Histórico de consultas</h2><p className="mt-1 text-sm text-neutral-600">Consulte o andamento e gerencie seus agendamentos.</p></div>
                {sortedAppointments.length ? (
                  <div className="divide-y divide-neutral-200 border-y border-neutral-200">
                    {sortedAppointments.map((appointment) => (
                          <article className="flex flex-wrap items-start gap-4 py-5" key={appointment.id}>
                        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-neutral-100 text-blue-700"><CalendarDays size={18} /></span>
                            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold">{appointment.reason}</h3><Badge className={appointment.status === "scheduled" ? "border-blue-200 bg-blue-50 text-blue-800" : ""} variant={APPOINTMENT_STATUS_VARIANT[appointment.status]}>{APPOINTMENT_STATUS_LABEL[appointment.status]}</Badge></div><p className="mt-1 text-sm text-neutral-600">{petNameById(appointment.petId)} · {customerName}</p><p className="mt-1 text-xs text-neutral-500">{formatDate(appointment.date)} às {appointment.time}</p>
                              {appointment.status === "scheduled" || appointment.status === "postponed" ? (
                                <div className="mt-3 flex flex-wrap items-center gap-1">
                                  <SmoothButton className="h-8 rounded-md px-2 text-xs text-neutral-600 hover:text-blue-700" onClick={() => editAppointment(appointment)} size="sm" type="button" variant="ghost"><CalendarClock size={14} />Editar data</SmoothButton>
                                  {appointment.status === "scheduled" ? <SmoothButton className="h-8 rounded-md px-2 text-xs text-neutral-600 hover:text-amber-700" onClick={() => updateAppointmentStatus(appointment.id, "postponed")} size="sm" type="button" variant="ghost"><CalendarClock size={14} />Adiar</SmoothButton> : null}
                                  <SmoothButton className="h-8 rounded-md px-2 text-xs text-neutral-600 hover:text-red-700" onClick={() => updateAppointmentStatus(appointment.id, "canceled")} size="sm" type="button" variant="ghost"><XCircle size={14} />Cancelar</SmoothButton>
                                  <SmoothButton className="h-8 rounded-md px-2 text-xs text-neutral-600 hover:text-emerald-700" onClick={() => updateAppointmentStatus(appointment.id, "completed")} size="sm" type="button" variant="ghost"><CheckCircle2 size={14} />Concluir</SmoothButton>
                                </div>
                              ) : null}
                            </div>
                      </article>
                    ))}
                  </div>
                ) : <p className="border-y border-neutral-200 py-8 text-sm text-neutral-500">Nenhuma consulta cadastrada.</p>}
              </div>
            </div>
          </section>
        ) : null}

        {activeSection === "tutores" ? (
          <section>
            <p className="mb-2 text-xs font-semibold text-blue-700">CADASTRO DA CLÍNICA</p>
            <h1 className="text-3xl font-semibold">Tutores</h1>

            <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(280px,.7fr)_1fr]">
              <form className="h-fit space-y-4 rounded-xl border border-neutral-200 p-5" onSubmit={saveTutor}>
                <h2 className="font-semibold">Adicionar tutor</h2>
                <label className="block space-y-2 text-sm font-medium">
                  Nome
                  <Input value={tutorName} onChange={(event) => setTutorName(event.target.value)} required />
                </label>
                <label className="block space-y-2 text-sm font-medium">
                  CPF
                  <Input value={tutorCpf} onChange={(event) => setTutorCpf(formatCpfInput(event.target.value))} placeholder="000.000.000-00" required />
                </label>
                <SmoothButton className="h-11 w-full rounded-lg" type="submit" color="neutral" variant="solid">
                  Salvar tutor
                </SmoothButton>
              </form>

              <div className="divide-y divide-neutral-200 border-y border-neutral-200">
                {tutores.map((tutor) => (
                  <article className="flex items-center gap-3 py-4" key={tutor.id}>
                    <span className="grid size-10 place-items-center rounded-full bg-neutral-100"><UserRound size={18} /></span>
                    <div><p className="text-sm font-medium">{tutor.nome}</p><p className="text-xs text-neutral-500">CPF: {maskCpf(tutor.cpf)}</p></div>
                  </article>
                ))}
                {tutores.length === 0 ? <p className="py-8 text-sm text-neutral-500">Nenhum tutor cadastrado.</p> : null}
              </div>
            </div>
          </section>
        ) : null}

        {activeSection === "pets" ? (
          <section>
            <p className="mb-2 text-xs font-semibold text-blue-700">CADASTRO DA CLÍNICA</p>
            <h1 className="text-3xl font-semibold">Pets</h1>

            <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(280px,.7fr)_1fr]">
              <form className="h-fit space-y-4 rounded-xl border border-neutral-200 p-5" onSubmit={savePet}>
                <h2 className="font-semibold">Adicionar pet</h2>
                <label className="block space-y-2 text-sm font-medium">
                  Nome
                  <Input value={petName} onChange={(event) => setPetName(event.target.value)} required />
                </label>
                <label className="block space-y-2 text-sm font-medium">
                  Espécie
                  <Input value={petSpecies} onChange={(event) => setPetSpecies(event.target.value)} placeholder="Ex.: Cão - Labrador" required />
                </label>
                <label className="block space-y-2 text-sm font-medium">
                  Tutor
                  <select className="h-11 w-full rounded-lg border border-neutral-300 px-3 text-sm" value={petTutorId} onChange={(event) => setPetTutorId(Number(event.target.value))} required>
                    <option value={0}>Selecione um tutor</option>
                    {tutores.map((tutor) => <option value={tutor.id} key={tutor.id}>{tutor.nome}</option>)}
                  </select>
                </label>
                <SmoothButton className="h-11 w-full rounded-lg" type="submit" color="neutral" variant="solid">
                  Salvar pet
                </SmoothButton>
              </form>

              <div className="divide-y divide-neutral-200 border-y border-neutral-200">
                {pets.map((pet) => (
                  <article className="flex items-center gap-3 py-4" key={pet.id}>
                    <span className="grid size-10 place-items-center rounded-full bg-neutral-100"><PawPrint size={18} /></span>
                    <div><p className="text-sm font-medium">{pet.name}</p><p className="text-xs text-neutral-500">{pet.species}</p></div>
                  </article>
                ))}
                {pets.length === 0 ? <p className="py-8 text-sm text-neutral-500">Nenhum pet cadastrado.</p> : null}
              </div>
            </div>
          </section>
        ) : null}

        {notice ? (
          <motion.p animate={{ opacity: 1, y: 0 }} className="fixed right-5 bottom-5 z-40 flex max-w-sm items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-800 shadow-lg" initial={{ opacity: 0, y: 8 }} role="status">
            <Check className="size-4 shrink-0 text-blue-700" />{notice}
            <button aria-label="Fechar aviso" className="ml-2 text-neutral-500 hover:text-black" onClick={() => setNotice("")} type="button">×</button>
          </motion.p>
        ) : null}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}