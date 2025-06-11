import { setupServer } from "msw/node";
import { graphql } from "msw";

const server = setupServer();

global.mockServer = server;

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
