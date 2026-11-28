import { ConfigError } from '#errors/config-error'
import { VERSION } from '#version'

/** The site this server reads. */
export const ORIGIN = 'https://example.com'

const HOME = 'https://github.com/<owner>/example-mcp'

/** A name such as example.com: nothing that could close the comment and forge the rest of the header. */
const OPERATOR = /^[A-Za-z0-9][A-Za-z0-9.-]{0,99}$/

export type Config = {
  /** Where the site answers: ORIGIN, or a test's in its place. */
  origin: URL
  /** Who is asking, sent with every request rather than passing for a browser. */
  userAgent: string
}

/**
 * The config this process's environment describes. MCP_OPERATOR is for whoever hosts the server for others: their
 * name goes into the user agent, so a site seeing many people's requests from one address knows whose they are.
 */
export function configFrom(env: Record<string, string | undefined>): Config {
  return { origin: new URL(ORIGIN), userAgent: userAgent(env.MCP_OPERATOR) }
}

function userAgent(operator: string | undefined): string {
  if (operator === undefined) return `example-mcp/${VERSION} (+${HOME})`
  if (!OPERATOR.test(operator)) {
    throw new ConfigError(
      'MCP_OPERATOR must be a name such as example.com: letters, digits, dots and hyphens, at most 100.',
    )
  }
  return `example-mcp/${VERSION} (+${HOME}; operated by ${operator})`
}
