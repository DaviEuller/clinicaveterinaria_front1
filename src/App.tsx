import { useState } from "react"
import Cadastro from "@/components/cadastro"
import Dashboard from "@/components/dashboard"
import Login from "@/components/login"

function nameFromEmail(email: string) {
  const name = email
    .split("@")[0]
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toLocaleUpperCase("pt-BR") + part.slice(1))
    .join(" ")

  return name || "Tutor"
}

export function App() {
  const [mode, setMode] = useState<"login" | "cadastro" | "home">("login")
  const [customerName, setCustomerName] = useState("Tutor")
  const [customerEmail, setCustomerEmail] = useState("")

  if (mode === "home") {
    return (
      <Dashboard
        customerName={customerName}
        customerEmail={customerEmail}
        onSignOut={() => {
          localStorage.removeItem("vetcare_token")
          setMode("login")
        }}
      />
    )
  }

  return (
    mode === "login" ? (
      <Login
        onAuthenticated={(email) => {
          setCustomerName(nameFromEmail(email))
          setCustomerEmail(email)
          setMode("home")
        }}
        onSwitch={() => setMode("cadastro")}
      />
    ) : (
      <Cadastro
        onAuthenticated={(name, email) => {
          setCustomerName(name.trim() || "Tutor")
          setCustomerEmail(email)
          setMode("home")
        }}
        onSwitch={() => setMode("login")}
      />
    )
  )
}

export default App
