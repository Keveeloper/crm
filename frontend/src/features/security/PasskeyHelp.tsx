import { Button } from '@/components/ui/button'
import { deviceOs, type DeviceOs } from './api'

const LOCAL_SETUP: Record<DeviceOs, string> = {
  windows:
    'Activa un PIN de Windows: ve a Configuración → Cuentas → Opciones de inicio de sesión → PIN (Windows Hello) → Configurar. Luego vuelve aquí e inténtalo de nuevo.',
  mac: 'Activa el llavero de iCloud: Configuración del Sistema → tu nombre → iCloud → Contraseñas. Luego vuelve aquí e inténtalo de nuevo.',
  iphone:
    'Revisa que tu iPhone tenga código (Configuración → Face ID y código) y el llavero de iCloud activo (Configuración → tu nombre → iCloud → Contraseñas).',
  android: 'Revisa que tu celular tenga bloqueo de pantalla (PIN, huella o patrón) y el Administrador de contraseñas de Google activo.',
  other: 'Activa el bloqueo del equipo (PIN, huella o cara). Luego vuelve aquí e inténtalo de nuevo.',
}

/** Qué hacer cuando no se puede crear la passkey en este equipo. */
export function CreatePasskeyHelp({ onUseOther, disabled }: { onUseOther?: () => void; disabled?: boolean }) {
  const os = deviceOs()
  const desktop = os === 'windows' || os === 'mac' || os === 'other'
  return (
    <div className="space-y-2 rounded-lg border border-line bg-muted/40 p-3.5 text-[13px] text-muted-foreground">
      <p className="font-semibold text-foreground">¿Cómo crear tu passkey?</p>
      {desktop ? (
        <ol className="list-decimal space-y-1.5 pl-4">
          <li>{LOCAL_SETUP[os]}</li>
          <li>
            O usa tu celular: abre <span className="font-semibold text-foreground">{window.location.host}</span> en el navegador del
            celular, ingresa con tu correo y contraseña y crea la passkey ahí. Después, en este computador, elige “iPhone o Android” y
            escanea el código QR (con el Bluetooth encendido).
          </li>
        </ol>
      ) : (
        <p>{LOCAL_SETUP[os]}</p>
      )}
      {desktop && onUseOther && (
        <Button type="button" variant="outline" size="sm" className="w-full" disabled={disabled} onClick={onUseOther}>
          Usar mi celular o una llave USB
        </Button>
      )}
      <p>Si sigue fallando, prueba con otro navegador o pide a tu administrador que desactive la passkey de tu usuario.</p>
    </div>
  )
}

/** Qué hacer cuando no se pudo confirmar con la passkey. */
export function ConfirmPasskeyHelp() {
  const os = deviceOs()
  const desktop = os === 'windows' || os === 'mac' || os === 'other'
  return (
    <div className="space-y-1.5 rounded-lg border border-line bg-muted/40 p-3.5 text-[13px] text-muted-foreground">
      {desktop && (
        <p>
          Si tu passkey está en tu celular: en la ventana elige “iPhone, iPad o dispositivo Android” y escanea el código QR con la
          cámara del celular. El Bluetooth del computador debe estar encendido.
        </p>
      )}
      <p>
        Si creaste tu passkey en otro navegador (por ejemplo Edge o Chrome), ingresa desde ese navegador: algunos la guardan solo
        para ellos.
      </p>
      <p>Si perdiste el dispositivo, pide a un administrador que revoque su passkey.</p>
    </div>
  )
}
