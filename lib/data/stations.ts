/**
 * Fallback station list for the home page when GET /api/stations cannot be reached.
 * The live search widget reads the API's active stations; this keeps the page usable offline.
 */
export type Station = {
  code: string
  name: string
  nameBn: string
  city: string
}

export const stations: Station[] = [
  { code: "DHK", name: "Dhaka (Kamalapur)", nameBn: "ঢাকা (কমলাপুর)", city: "Dhaka" },
  { code: "APT", name: "Dhaka Airport", nameBn: "ঢাকা বিমানবন্দর", city: "Dhaka" },
  { code: "CTG", name: "Chattogram", nameBn: "চট্টগ্রাম", city: "Chattogram" },
  { code: "CXB", name: "Cox's Bazar", nameBn: "কক্সবাজার", city: "Cox's Bazar" },
  { code: "SYL", name: "Sylhet", nameBn: "সিলেট", city: "Sylhet" },
  { code: "SMG", name: "Srimangal", nameBn: "শ্রীমঙ্গল", city: "Moulvibazar" },
  { code: "RAJ", name: "Rajshahi", nameBn: "রাজশাহী", city: "Rajshahi" },
  { code: "KHL", name: "Khulna", nameBn: "খুলনা", city: "Khulna" },
  { code: "JSR", name: "Jashore", nameBn: "যশোর", city: "Jashore" },
  { code: "BNP", name: "Benapole", nameBn: "বেনাপোল", city: "Jashore" },
  { code: "BHG", name: "Bhanga", nameBn: "ভাঙ্গা", city: "Faridpur" },
  { code: "RGP", name: "Rangpur", nameBn: "রংপুর", city: "Rangpur" },
  { code: "DNJ", name: "Dinajpur", nameBn: "দিনাজপুর", city: "Dinajpur" },
  { code: "PCG", name: "Panchagarh", nameBn: "পঞ্চগড়", city: "Panchagarh" },
  { code: "ISD", name: "Ishwardi", nameBn: "ঈশ্বরদী", city: "Pabna" },
  { code: "BOG", name: "Bogura", nameBn: "বগুড়া", city: "Bogura" },
  { code: "MYN", name: "Mymensingh", nameBn: "ময়মনসিংহ", city: "Mymensingh" },
  { code: "DWB", name: "Dewanganj Bazar", nameBn: "দেওয়ানগঞ্জ বাজার", city: "Jamalpur" },
  { code: "KSG", name: "Kishoreganj", nameBn: "কিশোরগঞ্জ", city: "Kishoreganj" },
  { code: "CML", name: "Cumilla", nameBn: "কুমিল্লা", city: "Cumilla" },
  { code: "NKL", name: "Noakhali", nameBn: "নোয়াখালী", city: "Noakhali" },
  { code: "CDP", name: "Chandpur", nameBn: "চাঁদপুর", city: "Chandpur" },
]

export function findStation(code: string | null | undefined) {
  return stations.find((s) => s.code === code) ?? null
}
