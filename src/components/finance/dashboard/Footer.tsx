import React from "react"

export const Footer = () => {
    return (
        <footer className="py-6 border-t border-border mt-10">
            <p className="text-sm text-center text-muted-foreground font-medium">
                © {new Date().getFullYear()} Victecnology lda. Todos los derechos reservados.
            </p>
        </footer>
    )
}