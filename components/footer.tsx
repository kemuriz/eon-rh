export default function Footer() {
  const currentYear = new Date().getFullYear()
  return (
    <footer className="py-4 px-6 border-t bg-background text-center text-sm text-muted-foreground">
      <p>&copy; {currentYear} Eon RH. Todos los derechos reservados.</p>
    </footer>
  )
}
