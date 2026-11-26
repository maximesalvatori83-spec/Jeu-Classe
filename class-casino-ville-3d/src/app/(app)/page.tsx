// Écran d'accueil après connexion : la ville 3D de Class Casino.
// L'ancien tableau de bord est conservé tel quel sur /tableau-de-bord (accessible depuis la ville et la Mairie).
import CityExperience from "@/components/city/CityExperience";
import { supabaseServer } from "@/lib/supabase/server";

export default async function Home() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const { data: p } = user ? await sb.from("profiles").select("username").eq("id", user.id).single() : { data: null };
  return <CityExperience username={p?.username ?? null} />;
}
