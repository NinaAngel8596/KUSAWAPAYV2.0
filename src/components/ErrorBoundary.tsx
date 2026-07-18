import React, { Component, ReactNode } from "react";
import ErrorState from "./ErrorState";
import { logger } from "../utils/logger";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Error Boundary de toda la app (envuelve <AppNavigator/> en App.js). Sin
 * esto, un error de render en cualquier pantalla tira la app entera a una
 * pantalla blanca sin explicación ni registro. Con esto: se loguea vía
 * logger.error (stack + componentStack) y se muestra un estado de error
 * con botón para reintentar, reutilizando ErrorState.
 *
 * Los Error Boundaries de React solo pueden ser componentes de clase — no
 * existe todavía un equivalente con hooks.
 *
 * Importante: esto NO reemplaza el try/catch de api/client.ts — cubre
 * errores de RENDER (algo revienta pintando la UI), no errores de red
 * (esos ya se manejan como estado normal en cada hook).
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }): void {
    logger.error("Error no controlado en la UI (Error Boundary)", {
      message: error.message,
      stack: error.stack,
      componentStack: info.componentStack,
    });
  }

  private reintentar = () => this.setState({ hasError: false });

  render() {
    if (this.state.hasError) {
      return (
        <ErrorState
          message="Algo salió mal. Intenta de nuevo."
          actionLabel="Reintentar"
          onAction={this.reintentar}
        />
      );
    }
    return this.props.children;
  }
}
