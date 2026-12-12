export default function BrandName() {
  return (
    <>
      <span aria-hidden="true">
        Un
        <span className="relative inline-block">
          ı
          <span className="absolute left-1/2 top-[0.16em] h-[0.22em] w-[0.22em] -translate-x-1/2 rounded-full bg-brand-orange" />
        </span>
        <span className="text-brand-orange">Plug</span>
      </span>
      <span className="sr-only">UniPlug</span>
    </>
  );
}
