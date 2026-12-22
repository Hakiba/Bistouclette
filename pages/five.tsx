import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect } from "react";
import { Container, Section, Text, TextLink } from "../components/ds";
import { SiteLayout } from "../components/site/SiteLayout";

/** Ancienne adresse de BistouProno : les liens déjà partagés continuent de marcher. */
export default function OldPronoPage() {
  const router = useRouter();

  useEffect(() => {
    void router.replace("/prono");
  }, [router]);

  return (
    <SiteLayout current='prono' title='BistouProno'>
      <Head>
        <meta name='robots' content='noindex' />
      </Head>
      <Section>
        <Container>
          <Text>
            BistouProno a changé d’adresse.{" "}
            <TextLink as={Link} href='/prono'>
              Aller aux pronos
            </TextLink>
          </Text>
        </Container>
      </Section>
    </SiteLayout>
  );
}
