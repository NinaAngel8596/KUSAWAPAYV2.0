// Punto único de logging de la app. Ningún otro archivo debe llamar a
// console.* directamente — todo pasa por acá, para que conectar un
// servicio externo de monitoreo (Sentry o el que sea) el día de mañana
// solo implique tocar este archivo, sin salir a buscar console.log
// repartidos por toda la app.
//
// Hoy solo imprime por consola, con distinto comportamiento en desarrollo
// (todo) vs producción (solo warn/error, para no filtrar detalles de
// debug ni llenar la consola de ruido en un build real).

type LogLevel = "debug" | "info" | "warn" | "error";
type LogContext = Record<string, unknown>;

// __DEV__ es global de React Native/Expo. El fallback es solo para que
// tsc no se queje si algún día esto se ejecuta fuera de ese entorno
// (ej. un test con Node puro).
const IS_DEV = typeof __DEV__ !== "undefined" ? __DEV__ : true;

function record(level: LogLevel, message: string, context?: LogContext): void {
  if (!IS_DEV && (level === "debug" || level === "info")) return;

  const prefix = `[${new Date().toISOString()}] [${level.toUpperCase()}]`;

  switch (level) {
    case "error":
      console.error(prefix, message, context ?? "");
      break;
    case "warn":
      console.warn(prefix, message, context ?? "");
      break;
    default:
      console.log(prefix, message, context ?? "");
  }

  // Punto de extensión: cuando se conecte un servicio externo, acá se
  // agrega el envío real (ej. Sentry.captureException / captureMessage),
  // sin tocar los ~15 lugares de la app que llaman a logger.*.
}

export const logger = {
  debug: (message: string, context?: LogContext) => record("debug", message, context),
  info: (message: string, context?: LogContext) => record("info", message, context),
  warn: (message: string, context?: LogContext) => record("warn", message, context),
  error: (message: string, context?: LogContext) => record("error", message, context),
};
