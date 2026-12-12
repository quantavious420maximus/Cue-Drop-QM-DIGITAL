import Image from 'next/image'

/** One accessible name, including when a small viewport shows only the symbol. */
export function OrbitBrand({ responsive = false }: { responsive?: boolean }) {
  return (
    <span className="crossing-brand">
      {responsive ? (
        <>
          <Image unoptimized src="/crossing/mark.svg" width={96} height={96} alt="Orbit Nibiru" />
          <Image unoptimized src="/crossing/wordmark.svg" width={226} height={62} alt="" />
        </>
      ) : (
        <Image unoptimized src="/crossing/logo.svg" width={341} height={96} alt="Orbit Nibiru" />
      )}
    </span>
  )
}
