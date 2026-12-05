import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import * as React from "react";

export const DEFAULT_FROM_EMAIL = "Stat Daddy <statdaddy@dilfsquad.com>";

export interface EmailTeamLink {
  id: string;
  name: string;
  url: string;
}

export interface StatsUpdatedEmailProps {
  playerName: string;
  teams: EmailTeamLink[];
}

const HEROUI_THEME = {
  background: "#09090b",
  content1: "#18181b",
  content2: "#27272a",
  border: "#27272a",
  borderSubtle: "#3f3f46",
  foreground: "#ecedee",
  muted: "#a1a1aa",
  subtle: "#71717a",
  primary: "#006fee",
  primaryForeground: "#ffffff",
  success: "#17c964",
} as const;

export function StatsUpdatedEmail({
  playerName,
  teams,
}: StatsUpdatedEmailProps): React.ReactElement {
  const teamCountLabel = teams.length === 1 ? "team" : "teams";
  const previewText = `New match stats added for ${teams.map((t) => t.name).join(" | ")}`;

  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.card}>
            <Text style={styles.badge}>DILF SQUAD • STATS UPDATE</Text>
            <Heading style={styles.heading}>New match stats are in</Heading>
            <Text style={styles.paragraph}>Hey {playerName},</Text>
            <Text style={styles.paragraph}>
              Stats were just updated for{" "}
              {teams.length === 1 ? "your team" : "your teams"}. Check the{" "}
              {teamCountLabel} below to see how things are going:
            </Text>

            <Section style={styles.teamList}>
              {teams.map((team) => (
                <Section key={team.id} style={styles.teamRow}>
                  <Row>
                    <Column style={styles.teamNameCol}>
                      <Text style={styles.teamName}>{team.name}</Text>
                    </Column>
                    <Column align="right" style={styles.teamBtnCol}>
                      <Button href={team.url} style={styles.button}>
                        View Stats
                      </Button>
                    </Column>
                  </Row>
                </Section>
              ))}
            </Section>

            <Section style={styles.signOff}>
              <Text style={styles.signOffLine}>Sincerely,</Text>
              <Text style={styles.signOffName}>Stat Daddy</Text>
              <Text style={styles.signOffTitle}>
                Director of Analytics &amp; Accountability, DILF Squad
              </Text>
            </Section>

            <Hr style={styles.divider} />
            <Text style={styles.footer}>
              DILF Squad • PUBG Stats Tracker • dilfsquad.com
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const styles: Record<string, React.CSSProperties> = {
  body: {
    backgroundColor: HEROUI_THEME.background,
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
    margin: "0",
    padding: "32px 16px",
  },
  container: {
    margin: "0 auto",
    maxWidth: "560px",
  },
  card: {
    backgroundColor: HEROUI_THEME.content1,
    border: `1px solid ${HEROUI_THEME.border}`,
    borderRadius: "14px",
    padding: "32px 28px",
  },
  badge: {
    color: HEROUI_THEME.success,
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.08em",
    margin: "0 0 12px 0",
  },
  heading: {
    color: HEROUI_THEME.foreground,
    fontSize: "22px",
    fontWeight: 700,
    lineHeight: "28px",
    margin: "0 0 16px 0",
  },
  paragraph: {
    color: HEROUI_THEME.muted,
    fontSize: "15px",
    lineHeight: "24px",
    margin: "0 0 14px 0",
  },
  teamList: {
    margin: "20px 0 8px 0",
  },
  teamRow: {
    backgroundColor: HEROUI_THEME.content2,
    border: `1px solid ${HEROUI_THEME.borderSubtle}`,
    borderRadius: "12px",
    marginBottom: "10px",
    padding: "12px 16px",
  },
  teamNameCol: {
    verticalAlign: "middle",
  },
  teamBtnCol: {
    verticalAlign: "middle",
    width: "120px",
  },
  teamName: {
    color: HEROUI_THEME.foreground,
    fontSize: "14px",
    fontWeight: 600,
    margin: "0",
  },
  button: {
    backgroundColor: HEROUI_THEME.primary,
    borderRadius: "10px",
    color: HEROUI_THEME.primaryForeground,
    display: "inline-block",
    fontSize: "13px",
    fontWeight: 600,
    padding: "9px 16px",
    textDecoration: "none",
  },
  divider: {
    borderColor: HEROUI_THEME.border,
    margin: "24px 0 16px 0",
  },
  signOff: {
    margin: "20px 0 0 0",
  },
  signOffLine: {
    color: HEROUI_THEME.muted,
    fontSize: "14px",
    lineHeight: "20px",
    margin: "0 0 4px 0",
  },
  signOffName: {
    color: HEROUI_THEME.foreground,
    fontSize: "14px",
    fontWeight: 600,
    lineHeight: "20px",
    margin: "0",
  },
  signOffTitle: {
    color: HEROUI_THEME.subtle,
    fontSize: "13px",
    lineHeight: "18px",
    margin: "2px 0 0 0",
  },
  footer: {
    color: HEROUI_THEME.subtle,
    fontSize: "12px",
    margin: "0",
    textAlign: "center",
  },
};

StatsUpdatedEmail.PreviewProps = {
  playerName: "Ben",
  teams: [
    {
      id: "5f4ae0a7-e30b-4f90-9b29-b65697b8416b",
      name: "Isaac, Cody, Trenton, Ben",
      url: "https://dilfsquad.com/team/5f4ae0a7-e30b-4f90-9b29-b65697b8416b",
    },
    {
      id: "5130b01b-a307-4939-9d7a-7abd6932f140",
      name: "Isaac, Ben",
      url: "https://dilfsquad.com/team/5130b01b-a307-4939-9d7a-7abd6932f140",
    },
  ],
} satisfies StatsUpdatedEmailProps;

export default StatsUpdatedEmail;
