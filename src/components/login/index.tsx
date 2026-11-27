import { useState, type FormEvent } from "react"
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, PawPrint } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import SmoothButton from "@/components/smoothui/smooth-button"
import Input from "@/components/smoothui/input"
import { api } from "@/lib/api"

type LoginProps = {
  onAuthenticated: (email: string) => void
  onSwitch: () => void
}

export default function Login({ onAuthenticated, onSwitch }: LoginProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const shouldReduceMotion = useReducedMotion()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError("")

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get("email") ?? "")

    try {
      const result = await api.login(email, String(formData.get("password") ?? ""))
      localStorage.setItem("vetcare_token", result.accessToken)
      onAuthenticated(result.user.email)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Falha ao entrar")
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.main
      animate={{ opacity: 1, y: 0 }}
      className="flex min-h-svh items-center justify-center bg-white px-6 py-12 text-black"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.45, ease: "easeOut" }}
    >
      <section className="w-full max-w-[380px]">
        <header className="mb-10 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-black text-white">
            <PawPrint size={22} />
          </span>
          <span>
            <span className="block text-base font-semibold">VetCare</span>
            <span className="mt-0.5 block text-xs text-neutral-500">CLÍNICA VETERINÁRIA</span>
          </span>
        </header>

        <div className="mb-8">
          <p className="mb-2 text-xs font-semibold text-blue-700">ÁREA DO CLIENTE</p>
          <h1 className="text-3xl font-semibold">Bem-vindo de volta</h1>
          <p className="mt-2 text-sm leading-6 text-neutral-600">Acesse sua conta para cuidar ainda melhor do seu pet.</p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <label className="block space-y-2 text-sm font-medium" htmlFor="login-email">
            E-mail
            <span className="relative block">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-neutral-500" aria-hidden="true" />
              <Input id="login-email" name="email" type="email" autoComplete="email" placeholder="voce@exemplo.com" required className="h-12 rounded-lg border-neutral-300 bg-white pl-10 text-sm placeholder:text-neutral-400 focus-visible:border-blue-600 focus-visible:ring-blue-600/20" />
            </span>
          </label>

          <label className="block space-y-2 text-sm font-medium" htmlFor="login-password">
            Senha
            <span className="relative block">
              <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-neutral-500" aria-hidden="true" />
              <Input id="login-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Sua senha" required className="h-12 rounded-lg border-neutral-300 bg-white pr-12 pl-10 text-sm placeholder:text-neutral-400 focus-visible:border-blue-600 focus-visible:ring-blue-600/20" />
              <button className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-blue-700" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}>
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}

          <SmoothButton className="!mt-7 h-12 w-full rounded-lg text-sm font-semibold" type="submit" variant="solid" color="neutral" suffix={<ArrowRight size={17} />} disabled={loading}>
            {loading ? "Entrando..." : "Entrar"}
          </SmoothButton>
        </form>

        <p className="mt-8 text-center text-sm text-neutral-600">
          Ainda não tem uma conta?{" "}
          <button className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-4 hover:text-blue-900" type="button" onClick={onSwitch}>
            Criar cadastro
          </button>
        </p>
        <p className="mt-12 text-center text-xs text-neutral-400">Cuidado e carinho em cada consulta.</p>
      </section>
    </motion.main>
  )
}