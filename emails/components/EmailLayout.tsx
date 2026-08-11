import {
  Body,
  Button,
  Column,
  Container,
  Font,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "react-email";
import type { CSSProperties, ReactNode } from "react";

type EmailLayoutProps = {
  preview: string;
  siteUrl: string;
  heading: string;
  children: ReactNode;
  cta?: { label: string; href: string };
};

const colors = {
  page: "#07060C",
  panel: "#0D0B15",
  panelInset: "#14101F",
  border: "#5B21B6",
  borderSoft: "#221149",
  text: "#F4F1FF",
  body: "#D8D1E5",
  muted: "#8F86A3",
  accent: "#8B5CF6",
  accentSoft: "#A78BFA",
};

const displayFont = "'Chakra Petch', Verdana, Arial, sans-serif";
const monoFont = "'JetBrains Mono', 'Courier New', Courier, monospace";
const bodyFont = "'IBM Plex Sans', Arial, Helvetica, sans-serif";

const bracket = (v: "Top" | "Bottom", h: "Left" | "Right"): CSSProperties => ({
  width: "16px",
  height: "16px",
  fontSize: "1px",
  lineHeight: "1px",
  [`border${v}`]: `2px solid ${colors.accentSoft}`,
  [`border${h}`]: `2px solid ${colors.accentSoft}`,
});

export function EmailLayout({ preview, siteUrl, heading, children, cta }: EmailLayoutProps) {
  return (
    <Html lang="ro">
      <Head>
        <Font
          fontFamily="Chakra Petch"
          fallbackFontFamily="Verdana"
          webFont={{
            url: "https://fonts.gstatic.com/s/chakrapetch/v13/cIflMapbsEk7TDLdtEz1BwkeJI9FRZXC3Ac.woff2",
            format: "woff2",
          }}
          fontWeight={700}
          fontStyle="normal"
        />
      </Head>
      <Preview>{preview}</Preview>
      <Body
        style={{
          margin: 0,
          padding: "32px 12px",
          backgroundColor: colors.page,
          // ponytail: scanline din CRT — doar Apple Mail o randează, restul văd fundal simplu
          backgroundImage:
            "repeating-linear-gradient(180deg, rgba(139,92,246,0.03) 0px, rgba(139,92,246,0.03) 1px, transparent 1px, transparent 4px)",
          color: colors.text,
          fontFamily: bodyFont,
        }}
      >
        <Container style={{ width: "100%", maxWidth: "560px", margin: "0 auto" }}>
          <Section style={{ padding: "0 4px 20px", textAlign: "center" }}>
            <Link href={siteUrl} style={{ textDecoration: "none", display: "inline-block" }}>
              <Img
                src={`${siteUrl}/logo-blghub.png`}
                width="112"
                height="75"
                alt="BLG Hub"
                style={{ display: "block", margin: "0 auto" }}
              />
            </Link>
          </Section>

          <Section
            style={{
              backgroundColor: colors.panel,
              border: `1px solid ${colors.borderSoft}`,
              borderRadius: "12px",
              boxShadow: "0 0 28px rgba(139,92,246,0.28)",
              padding: "10px",
            }}
          >
            <table
              role="presentation"
              width="100%"
              cellPadding="0"
              cellSpacing="0"
              style={{ borderCollapse: "collapse" }}
            >
              <tbody>
                <tr>
                  <td style={bracket("Top", "Left")}>&nbsp;</td>
                  <td style={{ fontSize: "1px", lineHeight: "1px" }}>&nbsp;</td>
                  <td style={bracket("Top", "Right")}>&nbsp;</td>
                </tr>
                <tr>
                  <td style={{ width: "16px", fontSize: "1px", lineHeight: "1px" }}>&nbsp;</td>
                  <td style={{ padding: "18px 8px" }}>
                    <Heading
                      style={{
                        margin: "0 0 16px",
                        color: colors.accentSoft,
                        fontFamily: displayFont,
                        fontSize: "24px",
                        lineHeight: "31px",
                        fontWeight: 700,
                        letterSpacing: "1.5px",
                        textTransform: "uppercase",
                      }}
                    >
                      {heading}
                    </Heading>
                    <Section style={{ color: colors.body, fontSize: "15px", lineHeight: "24px" }}>
                      {children}
                    </Section>
                    {cta ? (
                      <Section style={{ marginTop: "26px" }}>
                        <Button
                          href={cta.href}
                          style={{
                            display: "block",
                            width: "100%",
                            boxSizing: "border-box",
                            textAlign: "center",
                            backgroundColor: "#221149",
                            border: `1px solid ${colors.accent}`,
                            color: "#FFFFFF",
                            padding: "14px 26px",
                            borderRadius: "8px",
                            fontFamily: displayFont,
                            fontSize: "14px",
                            fontWeight: 700,
                            letterSpacing: "3px",
                            textTransform: "uppercase",
                            textDecoration: "none",
                          }}
                        >
                          {cta.label}
                        </Button>
                        <Text
                          style={{
                            margin: "14px 0 0",
                            color: colors.muted,
                            fontFamily: monoFont,
                            fontSize: "11px",
                            lineHeight: "17px",
                            wordBreak: "break-all",
                          }}
                        >
                          Dacă butonul nu funcționează, deschide:{" "}
                          <Link href={cta.href} style={{ color: colors.accentSoft }}>
                            {cta.href}
                          </Link>
                        </Text>
                      </Section>
                    ) : null}
                    <Hr style={{ borderColor: colors.borderSoft, margin: "28px 0 16px" }} />
                    <Text
                      style={{
                        margin: 0,
                        color: colors.muted,
                        fontFamily: monoFont,
                        fontSize: "11px",
                        lineHeight: "18px",
                        letterSpacing: "2px",
                        textTransform: "uppercase",
                      }}
                    >
                      BLG Hub · Casa esportului din Moldova
                    </Text>
                    <Text style={{ margin: "6px 0 0", fontSize: "11px", lineHeight: "18px" }}>
                      <Link href={siteUrl} style={{ color: colors.accentSoft, fontFamily: monoFont }}>
                        blghub.md
                      </Link>
                      <span style={{ color: colors.muted }}> · </span>
                      <Link
                        href={`${siteUrl}/contact`}
                        style={{ color: colors.accentSoft, fontFamily: monoFont }}
                      >
                        Contact
                      </Link>
                    </Text>
                  </td>
                  <td style={{ width: "16px", fontSize: "1px", lineHeight: "1px" }}>&nbsp;</td>
                </tr>
                <tr>
                  <td style={bracket("Bottom", "Left")}>&nbsp;</td>
                  <td style={{ fontSize: "1px", lineHeight: "1px" }}>&nbsp;</td>
                  <td style={bracket("Bottom", "Right")}>&nbsp;</td>
                </tr>
              </tbody>
            </table>
          </Section>

          <Text
            style={{
              margin: "18px 0 0",
              textAlign: "center",
              color: "#5E5573",
              fontFamily: monoFont,
              fontSize: "10px",
              lineHeight: "16px",
              letterSpacing: "1px",
            }}
          >
            [ TRANSMISIE BLG HUB ]
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export function InfoPanel({ children }: { children: ReactNode }) {
  return <Section style={{ marginTop: "18px" }}>{children}</Section>;
}

export function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Row>
      <Column style={{ padding: "7px 0", width: "170px", verticalAlign: "top" }}>
        <Text
          style={{
            margin: 0,
            color: colors.muted,
            fontFamily: monoFont,
            fontSize: "11px",
            lineHeight: "22px",
            letterSpacing: "2px",
            textTransform: "uppercase",
          }}
        >
          {label}
        </Text>
      </Column>
      <Column style={{ padding: "7px 0", verticalAlign: "top" }}>
        <Text
          style={{
            margin: 0,
            color: colors.text,
            fontSize: "15px",
            lineHeight: "22px",
            fontWeight: 700,
          }}
        >
          {value}
        </Text>
      </Column>
    </Row>
  );
}
