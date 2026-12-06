export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-6 py-24">
      <p className="font-mono text-sm tracking-widest uppercase opacity-70">
        Arca · en construcción
      </p>
      <h1 className="text-5xl leading-tight font-semibold tracking-tight sm:text-6xl">
        Artefactos de IA, listos para usar.
      </h1>
      <p className="max-w-xl text-lg opacity-80">
        Apps, dashboards y plantillas que otros ya construyeron con IA.
        Pruébalos antes de comprar.
      </p>
      <p className="text-sm opacity-60">
        Arca no está afiliada ni respaldada por Anthropic. Claude es una marca
        de Anthropic.
      </p>
    </main>
  );
}
