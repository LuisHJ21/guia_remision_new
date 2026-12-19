import {
  ArrowRightLeft,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CircleMinus,
  Eye,
  FilePlus2,
  FileText,
  History,
  Plus,
  Save,
  Send,
  TriangleAlert,
  Truck,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { api } from "../api";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Combobox } from "../components/Combobox";
import { Modal } from "../components/Modal";
import { useToast } from "../components/Toast";
import {
  Badge,
  Button,
  Field,
  Input,
  Section,
  Select,
  Switch,
  Textarea,
  cx,
} from "../components/ui";
import {
  docRelacionados,
  tiposDocForm,
} from "../lib/catalogos";
import { useCatalogos } from "../lib/CatalogosContext";
import type {
  Chofer,
  Entidad,
  Errores,
  GuiaDetalle,
  GuiaForm,
  GuiaResumen,
  Serie,
  TipoGuia,
} from "../types";
import { EntidadField } from "./EntidadField";
import { GuiaPreview } from "./GuiaPreview";
import { HistorialDrawer } from "./HistorialDrawer";
import { ItemsEditor } from "./ItemsEditor";
import {
  SECCIONES,
  TITULOS,
  ahoraLocal,
  erroresDe,
  faltantes,
  nuevaGuia,
  nuevoArticulo,
  numeroVisible,
  seriesDe,
  payload,
  reglas,
} from "./model";
import { appConfig } from "../config";

const soloAlfanum = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "");

type Rol = "cliente" | "remitente" | "destinatario" | "transportista";
type EstadoSunat = "no_enviada" | "ticket" | "aceptada" | "rechazada";
const estadoDe = (d: GuiaDetalle): EstadoSunat =>
  d.enviado ? "aceptada" : d.ticket ? "ticket" : "no_enviada";

/** Enfoca el primer campo con error (o el primero obligatorio vacío) de una sección. */
const enfocar = (sec: string) => {
  const root = document.getElementById(sec);
  if (!root) return;
  const el =
  root.querySelector<HTMLElement>('[aria-invalid="true"]') ??
  Array.from(
    root.querySelectorAll<HTMLElement>(
      '[data-required]:is(input, select, button[aria-haspopup])'
    )
  ).find((c) =>
    c.dataset.empty !== undefined
      ? c.dataset.empty === "true"
      : c.tagName !== "BUTTON" && !("value" in c && c.value)
  );

el?.focus({ preventScroll: true });
};

const camposSerie = (s: Serie) => ({
  serieguia: s.serie,
  prefijoguia: s.prefijo,
});

export function GuiaPage({ tipo }: { tipo: TipoGuia }) {
  const toast = useToast();
  const { user } = useAuth();
  const catalogos = useCatalogos();
  const motivoOpts = useMemo(
    () =>
      catalogos.motivos.map((m) => ({ id: m.id, text: `${m.text} (${m.id})` })),
    [catalogos],
  );
  const puertoOpts = useMemo(
    () =>
      catalogos.puertos.map((p) => ({ id: p.id, text: `${p.text} (${p.id})` })),
    [catalogos],
  );
  // Borrador por empresa y tipo: sobrevive a recargas, pestañas cerradas y al cambio Remitente/Transportista
  const claveBorrador = `gre_borrador_${user?.empresa.codigo}_${tipo}`;
  const [borrador] = useState<GuiaForm | null>(() => {
    try {
      const b = JSON.parse(
        localStorage.getItem(claveBorrador) ?? "null",
      ) as GuiaForm | null;
      return b
        ? { ...b, articulos: b.articulos.map((a) => nuevoArticulo(a)) }
        : null;
    } catch {
      return null;
    }
  });
  const [avisoBorrador, setAvisoBorrador] = useState(!!borrador);
  const [f, setF] = useState<GuiaForm>(() => borrador ?? nuevaGuia(tipo));
  const [errors, setErrors] = useState<Errores>({});
  const [dirty, setDirty] = useState(!!borrador);
  const [estado, setEstado] = useState<EstadoSunat | null>(null);
  const [carreta, setCarreta] = useState(false);
  const fechaTocada = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [guardando, setGuardando] = useState(false);
  const [series, setSeries] = useState<Serie[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const [choferes, setChoferes] = useState<Chofer[]>([]);
  const [historial, setHistorial] = useState(false);
  const [version, setVersion] = useState(0);
  const [preview, setPreview] = useState<{
    tipo: TipoGuia;
    numguia: string;
  } | null>(null);
  const [confirmarNueva, setConfirmarNueva] = useState(false);

  const r = reglas(f);
  const editando = !!f.numguia;
  const bloqueado = !!aviso;

  useEffect(() => {
    if (dirty) localStorage.setItem(claveBorrador, JSON.stringify(f));
    else localStorage.removeItem(claveBorrador);
  }, [f, dirty, claveBorrador]);

  // Ctrl+S guarda (solo si no hay un diálogo abierto encima)
  useEffect(() => {
    const h = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!document.querySelector("dialog[open]"))
          formRef.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  useEffect(() => {
    api
      .series()
      .then((s) => {
        const propias = seriesDe(tipo, s.series);
        setSeries(propias);
        setAviso(s.aviso);
        if (propias.length === 1)
          setF((x) =>
            x.numguia ? x : { ...x, ...camposSerie(propias[0]) },
          );
      })
      .catch((e: ApiError) =>
        toast("error", "No se pudieron cargar las series", e.message),
      );
    if (appConfig.listaConductores)
      api
        .choferes()
        .then(setChoferes)
        .catch(() => setChoferes([]));
  }, [toast, tipo]);

  // ------------------------------------------------------------------ estado
  const setMany = useCallback((cambios: Partial<GuiaForm>) => {
    setF((x) => ({ ...x, ...cambios }));
    setDirty(true);
    setErrors((e) => {
      const keys = Object.keys(cambios);
      if (!keys.some((k) => e[k])) return e;
      const n = { ...e };
      keys.forEach((k) => delete n[k]);
      return n;
    });
  }, []);
  const set = <K extends keyof GuiaForm>(k: K, v: GuiaForm[K]) =>
    setMany({ [k]: v } as Partial<GuiaForm>);

  const reiniciar = () => {
    setF({
      ...nuevaGuia(tipo),
      ...(series.length === 1 && camposSerie(series[0])),
    });
    setErrors({});
    setDirty(false);
    setEstado(null);
    setAvisoBorrador(false);
    setCarreta(false);
    fechaTocada.current = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cargarEnFormulario = (d: GuiaDetalle) => {
    setF({
      ...d.form,
      articulos: d.form.articulos.map((a) => nuevoArticulo(a)),
    });
    setErrors({});
    setDirty(false);
    setEstado(estadoDe(d));
    setAvisoBorrador(false);
    setPreview(null);
    setHistorial(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const editarDesdeHistorial = async (g: GuiaResumen) => {
    try {
      cargarEnFormulario(await api.guia(g.tipo, g.numguia));
      toast("info", `Editando guía ${numeroVisible(g.tipo, g.numguia)}`);
    } catch (e) {
      toast("error", "No se pudo cargar la guía", (e as ApiError).message);
    }
  };

  // ------------------------------------------------- selección de entidades
  /** Autocompleta partida/llegada con la dirección registrada de la entidad. */
  const aplicarDireccion = async (
    codigo: string,
    destino: "partida" | "llegada",
  ) => {
    try {
      const d = await api.direccion(codigo);
      if (!d?.direccion) return;
      setMany(
        destino === "partida"
          ? { dirpartida: d.direccion, codubigeop: d.ubigeo }
          : { dirllegada: d.direccion, codubigeof: d.ubigeo },
      );
    } catch {
      /* sin dirección registrada: el usuario la ingresa */
    }
  };

  const seleccionar = (rol: Rol, e: Entidad | null) => {
    const v = {
      codigo: e?.codigo ?? "",
      tipoDoc: e?.tipoDoc ?? "",
      nroDoc: e?.nroDoc ?? "",
      nombre: e?.nombre ?? "",
    };
    if (rol === "cliente") {
      setMany({
        codcliente: v.codigo,
        tipodoccliente: v.tipoDoc,
        nrocliente: v.nroDoc,
        nomcliente: v.nombre,
      });
      if (e) aplicarDireccion(e.codigo, r.esCompra ? "llegada" : "partida");
    } else if (rol === "remitente") {
      setMany({
        codrem: v.codigo,
        tipodocrem: v.tipoDoc,
        nrorem: v.nroDoc,
        nomrem: v.nombre,
      });
    } else if (rol === "destinatario") {
      setMany({
        coddesti: v.codigo,
        tipodocdesti: v.tipoDoc,
        nrodesti: v.nroDoc,
        nomdesti: v.nombre,
      });
      if (e) aplicarDireccion(e.codigo, r.esCompra ? "partida" : "llegada");
    } else {
      setMany({
        codtransp: v.codigo,
        tipodoctrans: v.tipoDoc,
        ructrans: v.nroDoc,
        nomtrans: v.nombre,
      });
    }
  };

  const seleccionarChofer = (c: Chofer | null) =>
    setMany({
      tipodocchofer: c?.tipoDoc ?? "",
      docchofer: c?.nroDoc ?? "",
      apechofer: c?.apellidos ?? "",
      nomchofer: c?.nombres ?? "",
      brevete: c ? soloAlfanum(c.brevete) : "",
    });

  const choferOpts = useMemo(
    () =>
      choferes.map((c) => ({
        id: c.nroDoc,
        text: `${c.apellidos} ${c.nombres}`,
        hint: `Doc. ${c.nroDoc}${c.brevete ? ` · Licencia ${c.brevete}` : ""}`,
        data: c,
      })),
    [choferes],
  );

  // ------------------------------------------------------------------ guardar
  const marcarErrores = (errs: Errores) => {
    setErrors(errs);
    const primera = Object.keys(SECCIONES).find((s) => erroresDe(errs, s) > 0);
    if (primera) ir(primera);
  };

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (guardando) return;
    // Lo que ya se sabe que falta se marca aquí, sin viajar al servidor
    if (falta.length) {
      marcarErrores(
        Object.fromEntries(falta.map((x) => [x.campo, "Dato obligatorio"])),
      );
      toast(
        "error",
        `Faltan ${falta.length} ${falta.length === 1 ? "dato obligatorio" : "datos obligatorios"}`,
      );
      return;
    }
    setGuardando(true);
    setErrors({});
    try {
      // Si el usuario no tocó la fecha de emisión, se emite con la hora de ahora
      const p = payload(
        editando || fechaTocada.current
          ? f
          : { ...f, fecregistro: ahoraLocal() },
      );
      const res = editando
        ? await api.actualizarGuia(p)
        : await api.crearGuia(p);
      toast(
        "success",
        editando ? "Guía actualizada" : "Guía registrada",
        `N° ${numeroVisible(res.tipo, res.numguia)}`,
      );
      cargarEnFormulario(await api.guia(res.tipo, res.numguia));
      setVersion((v) => v + 1);
      setPreview(res);
    } catch (err) {
      const ex = err as ApiError;
      marcarErrores(ex.errors);
      const n = Object.keys(ex.errors).length;
      toast(
        "error",
        n
          ? `Revise ${n} ${n === 1 ? "campo" : "campos"}`
          : "No se pudo guardar",
        n ? undefined : ex.message,
      );
    } finally {
      setGuardando(false);
    }
  };

  // Enter en un input no envía el formulario: pasa al siguiente campo
  const bloquearEnter = (e: KeyboardEvent<HTMLFormElement>) => {
    const t = e.target as HTMLElement;
    if (e.key !== "Enter" || t.tagName !== "INPUT") return;
    e.preventDefault();
    const campos = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>(
        "input:not(:disabled):not([readonly]), select:not(:disabled), textarea:not(:disabled), button[aria-haspopup]:not(:disabled)",
      ),
    );
    campos[campos.indexOf(t) + 1]?.focus();
  };

  const totalErrores = Object.keys(errors).length;
  const falta = useMemo(() => faltantes(f), [f]);
  /** Pendientes de una sección; undefined cuando la sección es opcional en esta guía. */
  const faltaEn = (sec: string) =>
    (sec === "sec-docrel" && !f.docrel && !r.requiereDam) ||
    (sec === "sec-conductor" && !r.requiereVehiculoConductor) ||
    (sec === "sec-transporte" && r.sinModalidad)
      ? undefined
      : falta.filter((x) => x.seccion === sec).length;
  const siguiente = falta[0];
  const primeraConError = Object.keys(SECCIONES).find(
    (s) => erroresDe(errors, s) > 0,
  );
  const ir = (sec: string) => {
    document
      .getElementById(sec)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => enfocar(sec));
  };
  const titulo = (sec: string) =>
    sec === "sec-transporte" && !r.esT ? "Vehículo" : TITULOS[sec];
  /** Guardada, sin cambios y sin enviar: la acción principal pasa a ser enviarla a SUNAT. */
  const porEnviar =
    editando && !dirty && (estado === "no_enviada" || estado === "rechazada");
  const abrirPreview = () =>
    setPreview({ tipo: f.tipoguia, numguia: f.numguia });

  // ------------------------------------------------------------------ vista
  return (
    <>
      {/* Encabezado */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-700 text-white sm:size-14">
            {tipo === "T" ? (
              <FileText className="size-6 sm:size-7" aria-hidden />
            ) : (
              <Truck className="size-6 sm:size-7" aria-hidden />
            )}
          </span>
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              <span>
                Guía{" "}
                <span className="text-brand-700">
                  {tipo === "T" ? "Remitente" : "Transportista"}
                </span>
              </span>
              {!editando ? (
                <Badge>Nueva</Badge>
              ) : estado === "aceptada" ? (
                <Badge tone="green">Aceptada por SUNAT</Badge>
              ) : estado === "ticket" ? (
                <Badge tone="amber">Ticket pendiente</Badge>
              ) : estado === "rechazada" ? (
                <Badge tone="red">Rechazada por SUNAT</Badge>
              ) : (
                <Badge tone="blue">Guardada · no enviada</Badge>
              )}
              {dirty && <Badge tone="amber">Cambios sin guardar</Badge>}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {editando ? (
                <span className="font-medium text-slate-900 tabular-nums">
                  {numeroVisible(f.tipoguia, f.numguia)}
                </span>
              ) : (
                "Borrador"
              )}
              {" · "}Tipo {tipo === "T" ? "09" : "31"} SUNAT
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="soft"
            icon={History}
            onClick={() => setHistorial(true)}
          >
            Historial
          </Button>
          <Button
            variant="outline"
            icon={FilePlus2}
            onClick={() => (dirty ? setConfirmarNueva(true) : reiniciar())}
          >
            Nueva guía
          </Button>
        </div>
      </div>

      {avisoBorrador && (
        <div
          role="status"
          className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900"
        >
          <p className="min-w-0 flex-1">
            Recuperamos el borrador que dejó sin guardar.
          </p>
          <Button variant="ghost" size="sm" onClick={reiniciar}>
            Descartar borrador
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setAvisoBorrador(false)}
          >
            Continuar
          </Button>
        </div>
      )}

      {aviso && (
        <div
          role="alert"
          className="mb-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900"
        >
          <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />
          <div>
            <p className="font-semibold">No puede emitir guías electrónicas</p>
            <p className="text-sm">{aviso}</p>
          </div>
        </div>
      )}

      <form
        ref={formRef}
        onSubmit={guardar}
        onKeyDown={bloquearEnter}
        noValidate
        autoComplete="off"
        className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]"
      >
        <fieldset
          disabled={bloqueado}
          className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5"
        >
          {/* 1. Datos de la guía */}
          <Section
            id="sec-datos"
            title={titulo("sec-datos")}
            errorCount={erroresDe(errors, "sec-datos")}
          >
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Field
                label={editando ? "Número de guía" : "Serie"}
                required
                error={errors.serieguia}
                hint={editando ? undefined : "El número se asigna al guardar."}
              >
                {(id, d) =>
                  editando ? (
                    <Input
                      id={id}
                      value={numeroVisible(f.tipoguia, f.numguia)}
                      readOnly
                      className="font-mono"
                    />
                  ) : (
                    <Select
                      id={id}
                      aria-describedby={d}
                      aria-invalid={!!errors.serieguia}
                      value={
                        f.serieguia &&
                        `${f.prefijoguia ?? ""}|${f.serieguia}`
                      }
                      onChange={(e) => {
                        const [prefijoguia, serieguia = ""] =
                          e.target.value.split("|");
                        setMany({ prefijoguia, serieguia });
                      }}
                    >
                      <option value="">Seleccione serie</option>
                      {series.map((s) => (
                        <option
                          key={`${s.prefijo}|${s.serie}`}
                          value={`${s.prefijo}|${s.serie}`}
                        >
                          {s.prefijo || tipo}
                          {s.serie}
                        </option>
                      ))}
                    </Select>
                  )
                }
              </Field>
              <Field
                label="Fecha y hora de emisión"
                required
                error={errors.fecregistro}
              >
                {(id, d) => (
                  <Input
                    id={id}
                    aria-describedby={d}
                    aria-invalid={!!errors.fecregistro}
                    type="datetime-local"
                    value={f.fecregistro}
                    onChange={(e) => {
                      fechaTocada.current = true;
                      set("fecregistro", e.target.value);
                    }}
                  />
                )}
              </Field>
              {r.esT && (
                <>
                  <Field
                    label="Motivo de traslado"
                    required
                    error={errors.codmotivo}
                  >
                    {(id, d) => (
                      <Combobox
                        id={id}
                        describedBy={d}
                        value={f.codmotivo}
                        options={motivoOpts}
                        invalid={!!errors.codmotivo}
                        clearable={false}
                        placeholder="Seleccione motivo"
                        onChange={(o) => set("codmotivo", o?.id ?? "")}
                      />
                    )}
                  </Field>
                  <fieldset
                    data-required
                    aria-describedby="modalidad-desc"
                    className="min-w-0"
                  >
                    <legend className="mb-1.5 text-sm font-medium text-slate-800 desk:text-[13px]">
                      Modalidad de transporte
                      <span className="ml-0.5 text-rose-600" aria-hidden>
                        *
                      </span>
                    </legend>
                    <div
                      className={cx(
                        "grid grid-cols-2 rounded-lg border bg-slate-50 p-1",
                        errors.codtrans
                          ? "border-rose-400"
                          : "border-slate-300",
                      )}
                    >
                      {catalogos.tiposTransporte.map((t) => (
                        <label
                          key={t.id}
                          className="grid min-h-11 cursor-pointer place-items-center rounded-md px-2 text-center text-sm font-medium text-slate-600 transition hover:text-slate-900 has-checked:bg-white has-checked:text-brand-800 has-checked:ring-1 has-checked:ring-slate-300 has-focus-visible:ring-2 has-focus-visible:ring-brand-500 desk:min-h-8"
                        >
                          <input
                            type="radio"
                            name="codtrans"
                            value={t.id}
                            checked={f.codtrans === t.id}
                            data-empty={!f.codtrans}
                            aria-invalid={!!errors.codtrans}
                            onChange={() => set("codtrans", t.id)}
                            className="sr-only"
                          />
                          {t.text}
                        </label>
                      ))}
                    </div>
                    <p
                      id="modalidad-desc"
                      className={cx(
                        "mt-1.5 text-sm text-pretty desk:text-xs",
                        errors.codtrans
                          ? "font-medium text-rose-600"
                          : "text-slate-500",
                      )}
                    >
                      {errors.codtrans ??
                        "Público: lo traslada una empresa de transporte. Privado: su propio vehículo."}
                    </p>
                  </fieldset>
                </>
              )}
              {r.requiereDescMotivo && (
                <Field
                  label="Descripción del motivo"
                  required
                  error={errors.descmotivo}
                  className="sm:col-span-2 xl:col-span-4"
                >
                  {(id, d) => (
                    <Input
                      id={id}
                      aria-describedby={d}
                      aria-invalid={!!errors.descmotivo}
                      value={f.descmotivo}
                      maxLength={100}
                      placeholder="Describa el motivo de traslado"
                      onChange={(e) => set("descmotivo", e.target.value)}
                    />
                  )}
                </Field>
              )}
            </div>
          </Section>

          {/* 2. Participantes */}
          <Section
            id="sec-participantes"
            title={titulo("sec-participantes")}
            errorCount={erroresDe(errors, "sec-participantes")}
          >
            <div className="grid gap-4 lg:grid-cols-2">
              {r.esT ? (
                <EntidadField
                  label="Cliente"
                  hint={
                    r.esCompra
                      ? "Opcional. Al elegirlo, su dirección se usa como punto de llegada."
                      : "Opcional. Al elegirlo, su dirección se usa como punto de partida."
                  }
                  error={errors.nrocliente}
                  value={{
                    codigo: f.codcliente,
                    tipoDoc: f.tipodoccliente,
                    nroDoc: f.nrocliente,
                    nombre: f.nomcliente,
                  }}
                  onChange={(e) => seleccionar("cliente", e)}
                />
              ) : (
                <EntidadField
                  label="Remitente"
                  required
                  error={errors.nrorem}
                  value={{
                    codigo: f.codrem,
                    tipoDoc: f.tipodocrem,
                    nroDoc: f.nrorem,
                    nombre: f.nomrem,
                  }}
                  onChange={(e) => seleccionar("remitente", e)}
                />
              )}
              <EntidadField
                label={r.esCompra ? "Proveedor" : "Destinatario"}
                required
                hint={
                  r.destinoExtranjero
                    ? "Exportación: puede editar los datos del destinatario extranjero abajo."
                    : undefined
                }
                error={errors.nrodesti ?? errors.nomdesti}
                value={{
                  codigo: f.coddesti,
                  tipoDoc: f.tipodocdesti,
                  nroDoc: f.nrodesti,
                  nombre: f.nomdesti,
                }}
                onChange={(e) => seleccionar("destinatario", e)}
              />
            </div>
            {r.destinoExtranjero && (
              <div className="mt-4 grid gap-4 rounded-lg bg-slate-50 p-4 sm:grid-cols-2 xl:grid-cols-4">
                <Field label="Tipo doc." error={errors.tipodocdesti}>
                  {(id) => (
                    <Select
                      id={id}
                      value={f.tipodocdesti}
                      onChange={(e) => set("tipodocdesti", e.target.value)}
                    >
                      <option value="">—</option>
                      {tiposDocForm(catalogos.tiposDoc).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.text}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label="N° documento">
                  {(id) => (
                    <Input
                      id={id}
                      value={f.nrodesti}
                      maxLength={15}
                      onChange={(e) => set("nrodesti", e.target.value)}
                    />
                  )}
                </Field>
                <Field label="Nombre / razón social" className="sm:col-span-2">
                  {(id) => (
                    <Input
                      id={id}
                      value={f.nomdesti}
                      maxLength={250}
                      onChange={(e) => set("nomdesti", e.target.value)}
                    />
                  )}
                </Field>
              </div>
            )}
          </Section>

          {/* 3. Documento relacionado */}
          <Section
            id="sec-docrel"
            title={titulo("sec-docrel")}
            description={
              r.requiereDam
                ? "Obligatorio: DAM (50) o DS (52) para importación/exportación."
                : "Factura, boleta, DAM u otro documento que sustenta el traslado."
            }
            errorCount={erroresDe(errors, "sec-docrel")}
            actions={
              <Switch
                checked={f.docrel}
                onChange={(v) => set("docrel", v)}
                label={f.docrel ? "Sí" : "No"}
                disabled={bloqueado}
              />
            }
          >
            {f.docrel ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <Field
                  label="Tipo de documento"
                  required
                  error={errors.tdocrel}
                >
                  {(id, d) => (
                    <Select
                      id={id}
                      aria-describedby={d}
                      aria-invalid={!!errors.tdocrel}
                      value={f.tdocrel}
                      onChange={(e) => set("tdocrel", e.target.value)}
                    >
                      <option value="">Seleccione</option>
                      {docRelacionados(catalogos.docRelacionados, tipo).map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.text} ({o.id})
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field
                  label="N° de documento"
                  required
                  error={errors.ndocrel}
                  hint="Ej. F001-123"
                >
                  {(id, d) => (
                    <Input
                      id={id}
                      aria-describedby={d}
                      aria-invalid={!!errors.ndocrel}
                      value={f.ndocrel}
                      maxLength={30}
                      onChange={(e) => set("ndocrel", e.target.value)}
                    />
                  )}
                </Field>
                <Field
                  label="RUC del emisor"
                  required={!["50", "52"].includes(f.tdocrel)}
                  error={errors.rucrel}
                >
                  {(id, d) => (
                    <Input
                      id={id}
                      aria-describedby={d}
                      aria-invalid={!!errors.rucrel}
                      value={f.rucrel}
                      maxLength={11}
                      inputMode="numeric"
                      onChange={(e) =>
                        set("rucrel", e.target.value.replace(/\D/g, ""))
                      }
                    />
                  )}
                </Field>
              </div>
            ) : (
              <p
                className={cx(
                  "text-sm",
                  errors.tdocrel
                    ? "font-medium text-rose-700"
                    : "text-slate-600",
                )}
              >
                {errors.tdocrel ?? "Sin documento relacionado."}
              </p>
            )}
          </Section>

          {/* 4. Bienes */}
          <Section
            id="sec-bienes"
            title={titulo("sec-bienes")}
            errorCount={erroresDe(errors, "sec-bienes")}
          >
            <ItemsEditor
              items={f.articulos}
              onChange={(a) => setMany({ articulos: a })}
              errors={errors}
              requiereDam={r.requiereDam}
              disabled={bloqueado}
            />
          </Section>

          {/* 5. Traslado */}
          <Section
            id="sec-traslado"
            title={titulo("sec-traslado")}
            errorCount={erroresDe(errors, "sec-traslado")}
          >
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Field
                label="Fecha de inicio de traslado"
                required
                error={errors.fechtraslado}
                hint="No puede ser anterior a la emisión."
              >
                {(id, d) => (
                  <Input
                    id={id}
                    aria-describedby={d}
                    aria-invalid={!!errors.fechtraslado}
                    type="date"
                    value={f.fechtraslado}
                    onChange={(e) => set("fechtraslado", e.target.value)}
                  />
                )}
              </Field>
              {r.requiereFechaEntrega && (
                <Field
                  label="Entrega al transportista"
                  required
                  error={errors.fechentrega}
                  hint="Requerida en transporte público."
                >
                  {(id, d) => (
                    <Input
                      id={id}
                      aria-describedby={d}
                      aria-invalid={!!errors.fechentrega}
                      type="date"
                      value={f.fechentrega}
                      onChange={(e) => set("fechentrega", e.target.value)}
                    />
                  )}
                </Field>
              )}
              <Field
                label="Peso bruto total"
                required
                error={errors.pesobrutot ?? errors.pesobrutom}
              >
                {(id, d) => (
                  <div className="flex">
                    <Input
                      id={id}
                      aria-describedby={d}
                      aria-invalid={!!errors.pesobrutot}
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={f.pesobrutot}
                      onChange={(e) => set("pesobrutot", e.target.value)}
                      className="rounded-r-none"
                    />
                    <Select
                      aria-label="Unidad de peso"
                      value={f.pesobrutom}
                      onChange={(e) => set("pesobrutom", e.target.value)}
                      className="w-32 shrink-0 rounded-l-none border-l-0"
                    >
                      <option value="KGM">kg</option>
                      <option value="TNE">toneladas</option>
                    </Select>
                  </div>
                )}
              </Field>
            </div>
            {r.esT && (
              <div className="mt-4 grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-3">
                <Field
                  label="Puerto"
                  hint="Solo si el traslado es hacia o desde un puerto."
                >
                  {(id, d) => (
                    <Combobox
                      id={id}
                      describedBy={d}
                      value={f.codpuerto}
                      options={puertoOpts}
                      placeholder="Sin puerto"
                      onChange={(o) => set("codpuerto", o?.id ?? "")}
                    />
                  )}
                </Field>
                {(f.codpuerto || f.ncontenedor || f.nprecinto) && (
                  <>
                    <Field
                      label="N° de contenedor"
                      required={!!f.codpuerto}
                      error={errors.ncontenedor}
                      hint="4 letras y 7 dígitos, ej. MSCU1234567"
                    >
                      {(id, d) => (
                        <Input
                          id={id}
                          aria-describedby={d}
                          aria-invalid={!!errors.ncontenedor}
                          value={f.ncontenedor}
                          maxLength={11}
                          onChange={(e) =>
                            set("ncontenedor", soloAlfanum(e.target.value))
                          }
                        />
                      )}
                    </Field>
                    <Field label="N° de precinto">
                      {(id) => (
                        <Input
                          id={id}
                          value={f.nprecinto}
                          maxLength={20}
                          onChange={(e) => set("nprecinto", e.target.value)}
                        />
                      )}
                    </Field>
                  </>
                )}
              </div>
            )}
          </Section>

          {/* 6. Transporte */}
          <Section
            id="sec-transporte"
            title={titulo("sec-transporte")}
            description={
              r.sinModalidad
                ? "Depende de la modalidad de transporte: elíjala en Datos de la guía."
                : r.publico
                  ? "Transporte público: el transportista es obligatorio; el vehículo es opcional."
                  : r.esT
                    ? "Transporte privado: el vehículo es obligatorio."
                    : undefined
            }
            errorCount={erroresDe(errors, "sec-transporte")}
          >
            {r.esT && (
              <div className="mb-4">
                <EntidadField
                  label="Transportista"
                  required={r.publico}
                  hint={r.publico ? "" : undefined}
                  error={errors.ructrans}
                  value={{
                    codigo: f.codtransp,
                    tipoDoc: f.tipodoctrans,
                    nroDoc: f.ructrans,
                    nombre: f.nomtrans,
                  }}
                  onChange={(e) => seleccionar("transportista", e)}
                />
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
              <Field
                label="Placa del vehículo"
                required={r.requiereVehiculoConductor}
                error={errors.nplaca}
                hint=""
                className="xl:col-span-2"
              >
                {(id, d) => (
                  <Input
                    id={id}
                    aria-describedby={d}
                    aria-invalid={!!errors.nplaca}
                    value={f.nplaca}
                    maxLength={8}
                    onChange={(e) => set("nplaca", soloAlfanum(e.target.value))}
                  />
                )}
              </Field>
              <Field label="Marca" className="xl:col-span-2">
                {(id) => (
                  <Input
                    id={id}
                    value={f.mvehiculo}
                    maxLength={25}
                    onChange={(e) => set("mvehiculo", e.target.value)}
                  />
                )}
              </Field>
              <Field
                label="Registro MTC"
                error={errors.mtc}
                hint="Constancia de inscripción del vehículo, si la tiene."
                className="xl:col-span-2"
              >
                {(id, d) => (
                  <Input
                    id={id}
                    aria-describedby={d}
                    aria-invalid={!!errors.mtc}
                    value={f.mtc}
                    maxLength={20}
                    onChange={(e) => set("mtc", soloAlfanum(e.target.value))}
                  />
                )}
              </Field>
              {carreta || f.nplaca2 || f.mtc2 ? (
                <>
                  <Field
                    label="Placa de carreta"
                    error={errors.nplaca2}
                    className="xl:col-span-2"
                  >
                    {(id, d) => (
                      <Input
                        id={id}
                        aria-describedby={d}
                        aria-invalid={!!errors.nplaca2}
                        value={f.nplaca2}
                        maxLength={8}
                        onChange={(e) =>
                          set("nplaca2", soloAlfanum(e.target.value))
                        }
                      />
                    )}
                  </Field>
                  <Field
                    label="Registro MTC carreta"
                    error={errors.mtc2}
                    className="xl:col-span-2"
                  >
                    {(id, d) => (
                      <Input
                        id={id}
                        aria-describedby={d}
                        aria-invalid={!!errors.mtc2}
                        value={f.mtc2}
                        maxLength={20}
                        onChange={(e) =>
                          set("mtc2", soloAlfanum(e.target.value))
                        }
                      />
                    )}
                  </Field>
                </>
              ) : (
                <div className="flex items-end xl:col-span-2">
                  <Button
                    variant="ghost"
                    icon={Plus}
                    onClick={() => setCarreta(true)}
                  >
                    Agregar carreta
                  </Button>
                </div>
              )}
            </div>
          </Section>

          {/* 7. Conductor */}
          <Section
            id="sec-conductor"
            title={titulo("sec-conductor")}
            description={
              r.sinModalidad
                ? "Depende de la modalidad de transporte."
                : !r.requiereVehiculoConductor
                  ? "No es obligatorio en transporte público."
                  : undefined
            }
            errorCount={erroresDe(errors, "sec-conductor")}
          >
            {appConfig.listaConductores && (
              <Field
                label="Buscar en el maestro de conductores"
                hint="Autocompleta los datos; también puede ingresarlos manualmente."
                className="mb-4 max-w-xl"
              >
                {(id, d) => (
                  <Combobox<Chofer>
                    id={id}
                    describedBy={d}
                    value={
                      choferOpts.some((o) => o.id === f.docchofer)
                        ? f.docchofer
                        : ""
                    }
                    options={choferOpts}
                    placeholder="Seleccione conductor"
                    onChange={(o) => seleccionarChofer(o?.data ?? null)}
                  />
                )}
              </Field>
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field
                label="Tipo de documento"
                required={r.requiereVehiculoConductor}
                error={errors.tipodocchofer}
              >
                {(id, d) => (
                  <Select
                    id={id}
                    aria-describedby={d}
                    aria-invalid={!!errors.tipodocchofer}
                    value={f.tipodocchofer}
                    onChange={(e) => set("tipodocchofer", e.target.value)}
                  >
                    <option value="">Seleccione</option>
                    {tiposDocForm(catalogos.tiposDoc).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.text}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field
                label="N° de documento"
                required={r.requiereVehiculoConductor}
                error={errors.docchofer}
              >
                {(id, d) => (
                  <Input
                    id={id}
                    aria-describedby={d}
                    aria-invalid={!!errors.docchofer}
                    value={f.docchofer}
                    maxLength={15}
                    onChange={(e) =>
                      set("docchofer", soloAlfanum(e.target.value))
                    }
                  />
                )}
              </Field>
              <Field
                label="Licencia de conducir"
                required={r.requiereVehiculoConductor}
                error={errors.brevete}
                hint="9 a 10 caracteres, ej. Q12345678"
              >
                {(id, d) => (
                  <Input
                    id={id}
                    aria-describedby={d}
                    aria-invalid={!!errors.brevete}
                    value={f.brevete}
                    maxLength={10}
                    onChange={(e) =>
                      set("brevete", soloAlfanum(e.target.value))
                    }
                  />
                )}
              </Field>
              <Field
                label="Nombres"
                required={r.requiereVehiculoConductor}
                error={errors.nomchofer}
              >
                {(id, d) => (
                  <Input
                    id={id}
                    aria-describedby={d}
                    aria-invalid={!!errors.nomchofer}
                    value={f.nomchofer}
                    maxLength={100}
                    onChange={(e) => set("nomchofer", e.target.value)}
                  />
                )}
              </Field>
              <Field
                label="Apellidos"
                required={r.requiereVehiculoConductor}
                error={errors.apechofer}
                className="lg:col-span-2"
              >
                {(id, d) => (
                  <Input
                    id={id}
                    aria-describedby={d}
                    aria-invalid={!!errors.apechofer}
                    value={f.apechofer}
                    maxLength={100}
                    onChange={(e) => set("apechofer", e.target.value)}
                  />
                )}
              </Field>
            </div>
          </Section>

          {/* 8. Puntos de partida y llegada */}
          <Section
            id="sec-puntos"
            title={titulo("sec-puntos")}
            errorCount={erroresDe(errors, "sec-puntos")}
            actions={
              <Button
                variant="ghost"
                size="sm"
                icon={ArrowRightLeft}
                disabled={bloqueado}
                onClick={() =>
                  setMany({
                    codubigeop: f.codubigeof,
                    dirpartida: f.dirllegada,
                    codubigeof: f.codubigeop,
                    dirllegada: f.dirpartida,
                  })
                }
              >
                Intercambiar
              </Button>
            }
          >
            <div className="grid gap-6 lg:grid-cols-2">
              {(
                [
                  ["Partida", "codubigeop", "dirpartida"],
                  ["Llegada", "codubigeof", "dirllegada"],
                ] as const
              ).map(([titulo, ub, dir]) => (
                <div key={titulo} className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Punto de {titulo.toLowerCase()}
                  </h3>
                  <Field label="Ubigeo" required error={errors[ub]} hint="">
                    {(id, d) => (
                      <Combobox
                        id={id}
                        describedBy={d}
                        value={f[ub]}
                        options={catalogos.ubigeos}
                        invalid={!!errors[ub]}
                        placeholder="Buscar distrito…"
                        onChange={(o) => set(ub, o?.id ?? "")}
                      />
                    )}
                  </Field>
                  <Field label="Dirección" required error={errors[dir]}>
                    {(id, d) => (
                      <Input
                        id={id}
                        aria-describedby={d}
                        aria-invalid={!!errors[dir]}
                        value={f[dir]}
                        maxLength={500}
                        onChange={(e) => set(dir, e.target.value)}
                      />
                    )}
                  </Field>
                </div>
              ))}
            </div>
          </Section>

          {/* 9. Observaciones */}
          <Section title="Observaciones" description="Se imprime en la guía.">
            <Textarea
              aria-label="Observaciones"
              value={f.obs}
              maxLength={250}
              onChange={(e) => set("obs", e.target.value.toUpperCase())}
            />
          </Section>
        </fieldset>

        {/* Resumen lateral (pantallas anchas) */}
        <aside
          className="sticky top-20 hidden rounded-xl border border-slate-200 bg-white lg:block print:hidden"
          aria-label="Resumen de la guía"
        >
          <div className="border-b border-slate-200 p-4">
            <p className="text-sm font-semibold text-slate-900">Resumen</p>
            <p className="mt-1 text-sm text-slate-600" role="status">
              {totalErrores > 0
                ? `${totalErrores} ${totalErrores === 1 ? "campo con error" : "campos con error"}`
                : falta.length
                  ? `${falta.length} ${falta.length === 1 ? "dato obligatorio pendiente" : "datos obligatorios pendientes"}`
                  : porEnviar
                    ? "Guardada. Falta enviarla a SUNAT."
                    : estado === "ticket"
                      ? "Enviada. Consulte el ticket en la vista previa."
                      : "Lista para guardar"}
            </p>
          </div>
          <ol className="p-2">
            {Object.keys(TITULOS).map((sec) => {
              const err = erroresDe(errors, sec);
              const n = faltaEn(sec);
              return (
                <li key={sec}>
                  <button
                    type="button"
                    onClick={() => ir(sec)}
                    className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm hover:bg-slate-50"
                  >
                    {err ? (
                      <CircleAlert
                        className="size-4 shrink-0 text-rose-600"
                        aria-hidden
                      />
                    ) : n === undefined ? (
                      <CircleMinus
                        className="size-4 shrink-0 text-slate-400"
                        aria-hidden
                      />
                    ) : n ? (
                      <CircleDashed
                        className="size-4 shrink-0 text-amber-600"
                        aria-hidden
                      />
                    ) : (
                      <CircleCheck
                        className="size-4 shrink-0 text-emerald-600"
                        aria-hidden
                      />
                    )}
                    <span className="min-w-0 flex-1 truncate text-slate-800">
                      {titulo(sec)}
                    </span>
                    <span
                      className={cx(
                        "text-xs tabular-nums",
                        err ? "font-medium text-rose-700" : "text-slate-500",
                      )}
                    >
                      {err ? (
                        `${err} ${err === 1 ? "error" : "errores"}`
                      ) : n ? (
                        `${n} pend.`
                      ) : (
                        <span className="sr-only">
                          {n === undefined ? "Opcional" : "Completa"}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="space-y-2 border-t border-slate-200 p-4">
            {siguiente && !totalErrores && (
              <button
                type="button"
                onClick={() => ir(siguiente.seccion)}
                className="w-full text-left text-sm text-slate-600 hover:text-slate-900"
              >
                Siguiente:{" "}
                <span className="font-medium text-brand-700 underline underline-offset-2">
                  {siguiente.label}
                </span>
              </button>
            )}
            {porEnviar && (
              <Button
                variant="success"
                icon={Send}
                onClick={abrirPreview}
                className="w-full"
              >
                Revisar y enviar a SUNAT
              </Button>
            )}
            <Button
              type="submit"
              variant={porEnviar ? "secondary" : "primary"}
              icon={Save}
              loading={guardando}
              disabled={bloqueado}
              className="w-full"
            >
              {editando ? "Actualizar guía" : "Guardar guía"}
            </Button>
            {editando && !porEnviar && (
              <Button
                variant="secondary"
                icon={Eye}
                onClick={abrirPreview}
                className="w-full"
              >
                Vista previa
              </Button>
            )}
          </div>
        </aside>

        {/* Barra inferior (celular y tablet vertical) */}
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white lg:hidden print:hidden">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] short:pt-2 short:pb-2 sm:px-6">
            <div className="min-w-0 flex-1 text-sm" role="status">
              {totalErrores > 0 ? (
                <button
                  type="button"
                  onClick={() => primeraConError && ir(primeraConError)}
                  className="flex items-center gap-1.5 text-left font-medium text-rose-700"
                >
                  <CircleAlert className="size-4 shrink-0" aria-hidden />
                  {totalErrores}{" "}
                  {totalErrores === 1 ? "campo con error" : "campos con error"}
                </button>
              ) : siguiente ? (
                <button
                  type="button"
                  onClick={() => ir(siguiente.seccion)}
                  className="block w-full min-w-0 text-left"
                >
                  <span className="block truncate font-medium text-slate-900">
                    Falta: {siguiente.label}
                  </span>
                  <span className="block text-slate-600">
                    {falta.length > 1 ? `y ${falta.length - 1} más · ` : ""}
                    Toque para ir
                  </span>
                </button>
              ) : (
                <span className="flex items-center gap-1.5 font-medium text-emerald-800">
                  <CircleCheck className="size-4 shrink-0" aria-hidden />{" "}
                  {porEnviar ? "Guardada · falta enviar" : "Lista para guardar"}
                </span>
              )}
            </div>
            {porEnviar ? (
              <Button
                variant="success"
                size="lg"
                className="short:h-10"
                icon={Send}
                onClick={abrirPreview}
              >
                Enviar
              </Button>
            ) : (
              <>
                {editando && (
                  <Button
                    variant="secondary"
                    icon={Eye}
                    aria-label="Vista previa"
                    onClick={abrirPreview}
                    className="px-3"
                  >
                    <span className="hidden sm:inline">Vista previa</span>
                  </Button>
                )}
                <Button
                  type="submit"
                  size="lg"
                  className="short:h-10"
                  icon={Save}
                  loading={guardando}
                  disabled={bloqueado}
                >
                  {editando ? "Actualizar" : "Guardar"}
                </Button>
              </>
            )}
          </div>
        </div>
      </form>

      <HistorialDrawer
        open={historial}
        tipo={tipo}
        version={version}
        onClose={() => setHistorial(false)}
        onEditar={editarDesdeHistorial}
        onVer={(g) => setPreview({ tipo: g.tipo, numguia: g.numguia })}
      />

      <GuiaPreview
        guia={preview}
        onClose={() => setPreview(null)}
        onEditar={(d) => {
          cargarEnFormulario(d);
          toast(
            "info",
            `Editando guía ${numeroVisible(d.form.tipoguia, d.form.numguia)}`,
          );
        }}
        onEstado={(res) => {
          setVersion((v) => v + 1);
          if (!res) return;
          const esta = !!preview && preview.numguia === f.numguia;
          if (res.estado === "aceptado" || res.estado === "duplicado") {
            toast("success", res.mensaje);
            if (esta) reiniciar();
          } else if (res.estado === "rechazado") {
            toast(
              "error",
              res.mensaje,
              "Corrija los datos en el formulario y vuelva a enviarla.",
            );
            if (esta) {
              setEstado("rechazada");
              setPreview(null);
            }
          } else {
            toast("warning", res.mensaje);
            if (esta) setEstado("ticket");
          }
        }}
      />

      <Modal
        open={confirmarNueva}
        onClose={() => setConfirmarNueva(false)}
        size="sm"
        title="¿Descartar cambios?"
        description="Hay cambios sin guardar en el formulario."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setConfirmarNueva(false)}
            >
              Seguir editando
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmarNueva(false);
                reiniciar();
              }}
            >
              Descartar y crear nueva
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">Se limpiarán todos los campos.</p>
      </Modal>
    </>
  );
}
