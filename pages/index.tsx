import { Hero } from "../components/home/Hero";
import { NextMatch } from "../components/home/NextMatch";
import { JoinSection, RideSection, TeamSection } from "../components/home/Sections";
import { SiteLayout } from "../components/site/SiteLayout";
import { clubMatches, nextMatch } from "../lib/clubMatches";
import { fiveApi } from "../lib/five";
import { useResource } from "../lib/useResource";

export default function HomePage() {
  // L'accueil reste complet sans l'API : le match et le podium s'ajoutent quand ils arrivent.
  const { data } = useResource(fiveApi.page);
  const matches = data?.matches ?? [];

  return (
    <SiteLayout
      current='home'
      description='Bistouclette, le club de vélo et de foot à 7 mixte : escapades en Auvergne, Ball Lovers et pronos entre membres.'
    >
      <Hero />
      <NextMatch match={nextMatch(clubMatches(matches)) ?? nextMatch(matches)} />
      <RideSection />
      <TeamSection players={data?.leaderboard ?? []} />
      <JoinSection />
    </SiteLayout>
  );
}
