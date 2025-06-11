import { test, expect, vi } from "vitest";
import { fivetran } from "../index.js";
import { graphql, HttpResponse } from "msw";

vi.stubEnv("GADGET_APP_URL", "https://test.gadget.app");
vi.stubEnv("GADGET_API_KEY", "test");
vi.stubEnv("GADGET_PAGE_SIZE", "2");

const ExampleAppMeta = {
  models: [
    {
      namespace: [],
      apiIdentifier: "posts",
      pluralApiIdentifier: "posts",
      filterGraphqlTypeName: "PostFilter",
      fields: [
        {
          apiIdentifier: "id",
          fieldType: "ID",
        },
        {
          apiIdentifier: "title",
          fieldType: "String",
        },
        {
          apiIdentifier: "content",
          fieldType: "RichText",
        },
        {
          apiIdentifier: "published",
          fieldType: "Boolean",
        },
        {
          apiIdentifier: "author",
          fieldType: "BelongsTo",
        },
        {
          apiIdentifier: "comments",
          fieldType: "HasMany",
        },
        {
          apiIdentifier: "createdAt",
          fieldType: "DateTime",
        },
        {
          apiIdentifier: "updatedAt",
          fieldType: "DateTime",
        },
      ],
    },
    {
      namespace: ["post"],
      apiIdentifier: "comments",
      pluralApiIdentifier: "comments",
      filterGraphqlTypeName: "PostCommentFilter",
      fields: [
        {
          apiIdentifier: "id",
          fieldType: "ID",
        },
        {
          apiIdentifier: "content",
          fieldType: "RichText",
        },
        {
          apiIdentifier: "post",
          fieldType: "BelongsTo",
        },
        {
          apiIdentifier: "commenter",
          fieldType: "BelongsTo",
        },
        {
          apiIdentifier: "createdAt",
          fieldType: "DateTime",
        },
        {
          apiIdentifier: "updatedAt",
          fieldType: "DateTime",
        },
      ],
    },
    {
      namespace: [],
      apiIdentifier: "user",
      pluralApiIdentifier: "users",
      filterGraphqlTypeName: "UserFilter",
      fields: [
        {
          apiIdentifier: "id",
          fieldType: "ID",
        },
        {
          apiIdentifier: "name",
          fieldType: "String",
        },
        {
          apiIdentifier: "email",
          fieldType: "Email",
        },
        {
          apiIdentifier: "profilePicture",
          fieldType: "File",
        },
        {
          apiIdentifier: "roles",
          fieldType: "RoleAssignments",
        },
        {
          apiIdentifier: "posts",
          fieldType: "HasMany",
        },
        {
          apiIdentifier: "comments",
          fieldType: "HasMany",
        },
        {
          apiIdentifier: "createdAt",
          fieldType: "DateTime",
        },
        {
          apiIdentifier: "updatedAt",
          fieldType: "DateTime",
        },
      ],
    },
  ],
};

const withMockedExampleData = async (options, run, queryAssertions) => {
  global.mockServer.use(
    graphql.query("GadgetMetaQuery", () => {
      return HttpResponse.json({
        data: { gadgetMeta: options.appMeta ?? ExampleAppMeta },
      });
    })
  );

  global.mockServer.use(
    graphql.query("GetPosts", (req) => {
      queryAssertions?.("GetPosts", req);

      return HttpResponse.json({
        data: {
          posts: options.posts ?? {
            edges: [],
            pageInfo: { hasNextPage: false, endCursor: null },
          },
        },
      });
    })
  );

  global.mockServer.use(
    graphql.query("GetPostComments", (req) => {
      queryAssertions?.("GetPostComments", req);

      return HttpResponse.json({
        data: {
          comments: options.comments ?? {
            edges: [],
            pageInfo: { hasNextPage: false, endCursor: null },
          },
        },
      });
    })
  );

  global.mockServer.use(
    graphql.query("GetUsers", (req) => {
      queryAssertions?.("GetUsers", req);

      return HttpResponse.json({
        data: {
          users: options.users ?? {
            edges: [
              {
                node: {
                  id: "1",
                  name: "John Doe",
                  email: "john.doe@example.com",
                  profilePicture: {
                    url: "https://example.com/profile.jpg",
                    fileName: "profile.jpg",
                    mimeType: "image/jpeg",
                    byteSize: 1000,
                  },
                  roles: {
                    key: "admin",
                    name: "Admin",
                  },
                  createdAt: "2024-01-01T00:00:00Z",
                  updatedAt: "2024-01-01T00:00:00Z",
                },
              },
            ],
            pageInfo: { hasNextPage: false, endCursor: "u1" },
          },
        },
      });
    })
  );

  await run();
};

test("initial sync with no more pages of data", async () => {
  await withMockedExampleData(
    {
      posts: {
        edges: [
          {
            node: {
              id: "1",
              title: "Hello, world!",
              content: { markdown: "Hello, world!" },
              published: true,
              authorId: "1",
              createdAt: "2025-01-01T00:00:00Z",
              updatedAt: "2025-01-01T00:00:00Z",
            },
          },
        ],
        pageInfo: { hasNextPage: false, endCursor: "p1" },
      },
      comments: {
        edges: [
          {
            node: {
              id: "1",
              content: { markdown: "Hello, world!" },
              postId: "1",
              commenterId: "1",
              createdAt: "2025-01-02T00:00:00Z",
              updatedAt: "2025-01-02T00:00:00Z",
            },
          },
        ],
        pageInfo: { hasNextPage: false, endCursor: "p1" },
      },
    },
    async () => {
      const result = await fivetran({});
      expect(result).toMatchInlineSnapshot(`
        {
          "delete": {},
          "hasMore": false,
          "insert": {
            "post_comments": [
              {
                "commenterId": "1",
                "content": {
                  "markdown": "Hello, world!",
                },
                "createdAt": "2025-01-02T00:00:00Z",
                "id": "1",
                "postId": "1",
                "updatedAt": "2025-01-02T00:00:00Z",
              },
            ],
            "posts": [
              {
                "authorId": "1",
                "content": {
                  "markdown": "Hello, world!",
                },
                "createdAt": "2025-01-01T00:00:00Z",
                "id": "1",
                "published": true,
                "title": "Hello, world!",
                "updatedAt": "2025-01-01T00:00:00Z",
              },
            ],
            "users": [
              {
                "createdAt": "2024-01-01T00:00:00Z",
                "email": "john.doe@example.com",
                "id": "1",
                "name": "John Doe",
                "profilePicture": {
                  "byteSize": 1000,
                  "fileName": "profile.jpg",
                  "mimeType": "image/jpeg",
                  "url": "https://example.com/profile.jpg",
                },
                "roles": {
                  "key": "admin",
                  "name": "Admin",
                },
                "updatedAt": "2024-01-01T00:00:00Z",
              },
            ],
          },
          "schema": {
            "post_comments": {
              "primary_key": [
                "id",
              ],
            },
            "posts": {
              "primary_key": [
                "id",
              ],
            },
            "users": {
              "primary_key": [
                "id",
              ],
            },
          },
          "state": {
            "post_comments": {
              "maxUpdatedAt": "2025-01-02T00:00:00Z",
            },
            "posts": {
              "maxUpdatedAt": "2025-01-01T00:00:00Z",
            },
            "users": {
              "maxUpdatedAt": "2024-01-01T00:00:00Z",
            },
          },
        }
      `);
    },
    (queryName, req) => {
      if (queryName === "GetPosts") {
        expect(req.query).toMatchInlineSnapshot(`
          "query GetPosts ($first: Int!) {
            posts(first: $first) {
              pageInfo {
                hasNextPage
                endCursor
              }
              edges {
                node {
                  id
                  title
                  content {
                    markdown
                  }
                  published
                  authorId
                  createdAt
                  updatedAt
                }
              }
            }
          }"
        `);
        expect(req.variables).toMatchInlineSnapshot(`
          {
            "first": 2,
          }
        `);
      } else if (queryName === "GetPostComments") {
        expect(req.query).toMatchInlineSnapshot(`
          "query GetPostComments ($first: Int!) {
            post {
              comments(first: $first) {
                pageInfo {
                  hasNextPage
                  endCursor
                }
                edges {
                  node {
                    id
                    content {
                      markdown
                    }
                    postId
                    commenterId
                    createdAt
                    updatedAt
                  }
                }
              }
            }
          }"
        `);
        expect(req.variables).toMatchInlineSnapshot(`
          {
            "first": 2,
          }
        `);
      } else if (queryName === "GetUsers") {
        expect(req.query).toMatchInlineSnapshot(`
          "query GetUsers ($first: Int!) {
            users(first: $first) {
              pageInfo {
                hasNextPage
                endCursor
              }
              edges {
                node {
                  id
                  name
                  email
                  profilePicture {
                    url
                    fileName
                    mimeType
                    byteSize
                  }
                  roles {
                    key
                    name
                  }
                  createdAt
                  updatedAt
                }
              }
            }
          }"
        `);
        expect(req.variables).toMatchInlineSnapshot(`
          {
            "first": 2,
          }
        `);
      }
    }
  );
});

test("initial sync with more pages of data", async () => {
  await withMockedExampleData(
    {
      posts: {
        edges: [
          {
            node: {
              id: "1",
              title: "Hello, world!",
              content: { markdown: "Hello, world!" },
              published: true,
              authorId: "1",
              createdAt: "2025-01-01T00:00:00Z",
              updatedAt: "2025-01-01T00:00:00Z",
            },
          },
          {
            node: {
              id: "2",
              title: "Hello, world 2!",
              content: { markdown: "Hello, world 2!" },
              published: true,
              authorId: "1",
              createdAt: "2025-01-03T00:00:00Z",
              updatedAt: "2025-01-03T00:00:00Z",
            },
          },
        ],
        pageInfo: { hasNextPage: true, endCursor: "p2" },
      },
      comments: {
        edges: [
          {
            node: {
              id: "1",
              content: { markdown: "Hello, world!" },
              postId: "1",
              commenterId: "1",
              createdAt: "2025-01-02T00:00:00Z",
              updatedAt: "2025-01-02T00:00:00Z",
            },
          },
          {
            node: {
              id: "2",
              content: { markdown: "Hello, world 2!" },
              postId: "1",
              commenterId: "1",
              createdAt: "2025-01-04T00:00:00Z",
              updatedAt: "2025-01-04T00:00:00Z",
            },
          },
        ],
        pageInfo: { hasNextPage: true, endCursor: "c2" },
      },
    },
    async () => {
      const result = await fivetran({});
      expect(result).toMatchInlineSnapshot(`
        {
          "delete": {},
          "hasMore": true,
          "insert": {
            "post_comments": [
              {
                "commenterId": "1",
                "content": {
                  "markdown": "Hello, world!",
                },
                "createdAt": "2025-01-02T00:00:00Z",
                "id": "1",
                "postId": "1",
                "updatedAt": "2025-01-02T00:00:00Z",
              },
              {
                "commenterId": "1",
                "content": {
                  "markdown": "Hello, world 2!",
                },
                "createdAt": "2025-01-04T00:00:00Z",
                "id": "2",
                "postId": "1",
                "updatedAt": "2025-01-04T00:00:00Z",
              },
            ],
            "posts": [
              {
                "authorId": "1",
                "content": {
                  "markdown": "Hello, world!",
                },
                "createdAt": "2025-01-01T00:00:00Z",
                "id": "1",
                "published": true,
                "title": "Hello, world!",
                "updatedAt": "2025-01-01T00:00:00Z",
              },
              {
                "authorId": "1",
                "content": {
                  "markdown": "Hello, world 2!",
                },
                "createdAt": "2025-01-03T00:00:00Z",
                "id": "2",
                "published": true,
                "title": "Hello, world 2!",
                "updatedAt": "2025-01-03T00:00:00Z",
              },
            ],
            "users": [
              {
                "createdAt": "2024-01-01T00:00:00Z",
                "email": "john.doe@example.com",
                "id": "1",
                "name": "John Doe",
                "profilePicture": {
                  "byteSize": 1000,
                  "fileName": "profile.jpg",
                  "mimeType": "image/jpeg",
                  "url": "https://example.com/profile.jpg",
                },
                "roles": {
                  "key": "admin",
                  "name": "Admin",
                },
                "updatedAt": "2024-01-01T00:00:00Z",
              },
            ],
          },
          "schema": {
            "post_comments": {
              "primary_key": [
                "id",
              ],
            },
            "posts": {
              "primary_key": [
                "id",
              ],
            },
            "users": {
              "primary_key": [
                "id",
              ],
            },
          },
          "state": {
            "post_comments": {
              "inProcessSync": {
                "cursor": "c2",
                "hasMore": true,
                "maxUpdatedAt": "2025-01-04T00:00:00Z",
              },
            },
            "posts": {
              "inProcessSync": {
                "cursor": "p2",
                "hasMore": true,
                "maxUpdatedAt": "2025-01-03T00:00:00Z",
              },
            },
            "users": {
              "inProcessSync": {
                "cursor": "u1",
                "hasMore": false,
                "maxUpdatedAt": "2024-01-01T00:00:00Z",
              },
            },
          },
        }
      `);
    }
  );
});

test("initial in progress sync with more pages of data", async () => {
  await withMockedExampleData(
    {
      posts: {
        edges: [
          {
            node: {
              id: "3",
              title: "Hello, world 3!",
              content: { markdown: "Hello, world 3!" },
              published: true,
              authorId: "1",
              createdAt: "2025-01-05T00:00:00Z",
              updatedAt: "2025-01-05T00:00:00Z",
            },
          },
          {
            node: {
              id: "4",
              title: "Hello, world 4!",
              content: { markdown: "Hello, world 4!" },
              published: true,
              authorId: "1",
              createdAt: "2025-01-07T00:00:00Z",
              updatedAt: "2025-01-07T00:00:00Z",
            },
          },
        ],
        pageInfo: { hasNextPage: true, endCursor: "p4" },
      },
      comments: {
        edges: [
          {
            node: {
              id: "3",
              content: { markdown: "Hello, world 3!" },
              postId: "3",
              commenterId: "1",
              createdAt: "2025-01-06T00:00:00Z",
              updatedAt: "2025-01-06T00:00:00Z",
            },
          },
        ],
        pageInfo: { hasNextPage: false, endCursor: "c3" },
      },
    },
    async () => {
      const result = await fivetran({
        post_comments: {
          inProcessSync: {
            cursor: "c2",
            hasMore: true,
            maxUpdatedAt: "2025-01-04T00:00:00Z",
          },
        },
        posts: {
          inProcessSync: {
            cursor: "p2",
            hasMore: true,
            maxUpdatedAt: "2025-01-03T00:00:00Z",
          },
        },
        users: {
          inProcessSync: {
            cursor: "u1",
            hasMore: false,
            maxUpdatedAt: "2024-01-01T00:00:00Z",
          },
        },
      });
      expect(result).toMatchInlineSnapshot(`
        {
          "delete": {},
          "hasMore": true,
          "insert": {
            "post_comments": [
              {
                "commenterId": "1",
                "content": {
                  "markdown": "Hello, world 3!",
                },
                "createdAt": "2025-01-06T00:00:00Z",
                "id": "3",
                "postId": "3",
                "updatedAt": "2025-01-06T00:00:00Z",
              },
            ],
            "posts": [
              {
                "authorId": "1",
                "content": {
                  "markdown": "Hello, world 3!",
                },
                "createdAt": "2025-01-05T00:00:00Z",
                "id": "3",
                "published": true,
                "title": "Hello, world 3!",
                "updatedAt": "2025-01-05T00:00:00Z",
              },
              {
                "authorId": "1",
                "content": {
                  "markdown": "Hello, world 4!",
                },
                "createdAt": "2025-01-07T00:00:00Z",
                "id": "4",
                "published": true,
                "title": "Hello, world 4!",
                "updatedAt": "2025-01-07T00:00:00Z",
              },
            ],
          },
          "schema": {
            "post_comments": {
              "primary_key": [
                "id",
              ],
            },
            "posts": {
              "primary_key": [
                "id",
              ],
            },
            "users": {
              "primary_key": [
                "id",
              ],
            },
          },
          "state": {
            "post_comments": {
              "inProcessSync": {
                "cursor": "c3",
                "hasMore": false,
                "maxUpdatedAt": "2025-01-06T00:00:00Z",
              },
            },
            "posts": {
              "inProcessSync": {
                "cursor": "p4",
                "hasMore": true,
                "maxUpdatedAt": "2025-01-07T00:00:00Z",
              },
            },
            "users": {
              "inProcessSync": {
                "cursor": "u1",
                "hasMore": false,
                "maxUpdatedAt": "2024-01-01T00:00:00Z",
              },
            },
          },
        }
      `);
    },
    (queryName, req) => {
      expect(queryName).not.toBe("GetUsers");

      if (queryName === "GetPosts") {
        expect(req.query).toMatchInlineSnapshot(`
          "query GetPosts ($first: Int!, $after: String) {
            posts(first: $first, after: $after) {
              pageInfo {
                hasNextPage
                endCursor
              }
              edges {
                node {
                  id
                  title
                  content {
                    markdown
                  }
                  published
                  authorId
                  createdAt
                  updatedAt
                }
              }
            }
          }"
        `);
        expect(req.variables).toMatchInlineSnapshot(`
          {
            "after": "p2",
            "first": 2,
          }
        `);
      } else if (queryName === "GetPostComments") {
        expect(req.query).toMatchInlineSnapshot(`
          "query GetPostComments ($first: Int!, $after: String) {
            post {
              comments(first: $first, after: $after) {
                pageInfo {
                  hasNextPage
                  endCursor
                }
                edges {
                  node {
                    id
                    content {
                      markdown
                    }
                    postId
                    commenterId
                    createdAt
                    updatedAt
                  }
                }
              }
            }
          }"
        `);
        expect(req.variables).toMatchInlineSnapshot(`
          {
            "after": "c2",
            "first": 2,
          }
        `);
      }
    }
  );
});

test("initial in progress sync with no more pages of data", async () => {
  await withMockedExampleData(
    {
      posts: {
        edges: [
          {
            node: {
              id: "5",
              title: "Hello, world 5!",
              content: { markdown: "Hello, world 5!" },
              published: true,
              authorId: "1",
              createdAt: "2025-01-09T00:00:00Z",
              updatedAt: "2025-01-09T00:00:00Z",
            },
          },
        ],
        pageInfo: { hasNextPage: false, endCursor: "p5" },
      },
    },
    async () => {
      const result = await fivetran({
        post_comments: {
          inProcessSync: {
            cursor: "c3",
            hasMore: false,
            maxUpdatedAt: "2025-01-06T00:00:00Z",
          },
        },
        posts: {
          inProcessSync: {
            cursor: "p4",
            hasMore: true,
            maxUpdatedAt: "2025-01-07T00:00:00Z",
          },
        },
        users: {
          inProcessSync: {
            cursor: "u1",
            hasMore: false,
            maxUpdatedAt: "2024-01-01T00:00:00Z",
          },
        },
      });
      expect(result).toMatchInlineSnapshot(`
        {
          "delete": {},
          "hasMore": false,
          "insert": {
            "posts": [
              {
                "authorId": "1",
                "content": {
                  "markdown": "Hello, world 5!",
                },
                "createdAt": "2025-01-09T00:00:00Z",
                "id": "5",
                "published": true,
                "title": "Hello, world 5!",
                "updatedAt": "2025-01-09T00:00:00Z",
              },
            ],
          },
          "schema": {
            "post_comments": {
              "primary_key": [
                "id",
              ],
            },
            "posts": {
              "primary_key": [
                "id",
              ],
            },
            "users": {
              "primary_key": [
                "id",
              ],
            },
          },
          "state": {
            "post_comments": {
              "maxUpdatedAt": "2025-01-06T00:00:00Z",
            },
            "posts": {
              "maxUpdatedAt": "2025-01-09T00:00:00Z",
            },
            "users": {
              "maxUpdatedAt": "2024-01-01T00:00:00Z",
            },
          },
        }
      `);
    },
    (queryName, req) => {
      expect(queryName).not.toBe("GetComments");
      expect(queryName).not.toBe("GetUsers");

      if (queryName === "GetPosts") {
        expect(req.query).toMatchInlineSnapshot(`
          "query GetPosts ($first: Int!, $after: String) {
            posts(first: $first, after: $after) {
              pageInfo {
                hasNextPage
                endCursor
              }
              edges {
                node {
                  id
                  title
                  content {
                    markdown
                  }
                  published
                  authorId
                  createdAt
                  updatedAt
                }
              }
            }
          }"
        `);
        expect(req.variables).toMatchInlineSnapshot(`
          {
            "after": "p4",
            "first": 2,
          }
        `);
      }
    }
  );
});

test("incremental sync with more pages of data", async () => {
  await withMockedExampleData(
    {
      posts: {
        edges: [
          {
            node: {
              id: "6",
              title: "Hello, world 6!",
              content: { markdown: "Hello, world 6!" },
              published: true,
              authorId: "1",
              createdAt: "2025-01-10T00:00:00Z",
              updatedAt: "2025-01-10T00:00:00Z",
            },
          },
          {
            node: {
              id: "7",
              title: "Hello, world 7!",
              content: { markdown: "Hello, world 7!" },
              published: true,
              authorId: "1",
              createdAt: "2025-01-11T00:00:00Z",
              updatedAt: "2025-01-11T00:00:00Z",
            },
          },
        ],
        pageInfo: { hasNextPage: true, endCursor: "p7" },
      },
      comments: {
        edges: [
          {
            node: {
              id: "5",
              content: { markdown: "Hello, world 5!" },
              postId: "6",
              commenterId: "1",
              createdAt: "2025-01-10T00:00:00Z",
              updatedAt: "2025-01-10T00:00:00Z",
            },
          },
          {
            node: {
              id: "6",
              content: { markdown: "Hello, world 6!" },
              postId: "6",
              commenterId: "1",
              createdAt: "2025-01-11T00:00:00Z",
              updatedAt: "2025-01-11T00:00:00Z",
            },
          },
        ],
        pageInfo: { hasNextPage: true, endCursor: "c5" },
      },
      users: {
        edges: [],
        pageInfo: { hasNextPage: false, endCursor: null },
      },
    },
    async () => {
      const result = await fivetran({
        post_comments: {
          maxUpdatedAt: "2025-01-06T00:00:00Z",
        },
        posts: {
          maxUpdatedAt: "2025-01-09T00:00:00Z",
        },
        users: {
          maxUpdatedAt: "2024-01-01T00:00:00Z",
        },
      });
      expect(result).toMatchInlineSnapshot(`
        {
          "delete": {},
          "hasMore": true,
          "insert": {
            "post_comments": [
              {
                "commenterId": "1",
                "content": {
                  "markdown": "Hello, world 5!",
                },
                "createdAt": "2025-01-10T00:00:00Z",
                "id": "5",
                "postId": "6",
                "updatedAt": "2025-01-10T00:00:00Z",
              },
              {
                "commenterId": "1",
                "content": {
                  "markdown": "Hello, world 6!",
                },
                "createdAt": "2025-01-11T00:00:00Z",
                "id": "6",
                "postId": "6",
                "updatedAt": "2025-01-11T00:00:00Z",
              },
            ],
            "posts": [
              {
                "authorId": "1",
                "content": {
                  "markdown": "Hello, world 6!",
                },
                "createdAt": "2025-01-10T00:00:00Z",
                "id": "6",
                "published": true,
                "title": "Hello, world 6!",
                "updatedAt": "2025-01-10T00:00:00Z",
              },
              {
                "authorId": "1",
                "content": {
                  "markdown": "Hello, world 7!",
                },
                "createdAt": "2025-01-11T00:00:00Z",
                "id": "7",
                "published": true,
                "title": "Hello, world 7!",
                "updatedAt": "2025-01-11T00:00:00Z",
              },
            ],
            "users": [],
          },
          "schema": {
            "post_comments": {
              "primary_key": [
                "id",
              ],
            },
            "posts": {
              "primary_key": [
                "id",
              ],
            },
            "users": {
              "primary_key": [
                "id",
              ],
            },
          },
          "state": {
            "post_comments": {
              "inProcessSync": {
                "cursor": "c5",
                "hasMore": true,
                "maxUpdatedAt": "2025-01-11T00:00:00Z",
              },
              "maxUpdatedAt": "2025-01-06T00:00:00Z",
            },
            "posts": {
              "inProcessSync": {
                "cursor": "p7",
                "hasMore": true,
                "maxUpdatedAt": "2025-01-11T00:00:00Z",
              },
              "maxUpdatedAt": "2025-01-09T00:00:00Z",
            },
            "users": {
              "inProcessSync": {
                "cursor": null,
                "hasMore": false,
                "maxUpdatedAt": null,
              },
              "maxUpdatedAt": "2024-01-01T00:00:00Z",
            },
          },
        }
      `);
    },
    (queryName, req) => {
      if (queryName === "GetPosts") {
        expect(req.query).toMatchInlineSnapshot(`
          "query GetPosts ($first: Int!, $filter: [undefined!]!) {
            posts(first: $first, filter: $filter) {
              pageInfo {
                hasNextPage
                endCursor
              }
              edges {
                node {
                  id
                  title
                  content {
                    markdown
                  }
                  published
                  authorId
                  createdAt
                  updatedAt
                }
              }
            }
          }"
        `);
        expect(req.variables).toMatchInlineSnapshot(`
          {
            "filter": [
              {
                "updatedAt": {
                  "greaterThan": "2025-01-09T00:00:00Z",
                },
              },
            ],
            "first": 2,
          }
        `);
      } else if (queryName === "GetPostComments") {
        expect(req.query).toMatchInlineSnapshot(`
          "query GetPostComments ($first: Int!, $filter: [undefined!]!) {
            post {
              comments(first: $first, filter: $filter) {
                pageInfo {
                  hasNextPage
                  endCursor
                }
                edges {
                  node {
                    id
                    content {
                      markdown
                    }
                    postId
                    commenterId
                    createdAt
                    updatedAt
                  }
                }
              }
            }
          }"
        `);
        expect(req.variables).toMatchInlineSnapshot(`
          {
            "filter": [
              {
                "updatedAt": {
                  "greaterThan": "2025-01-06T00:00:00Z",
                },
              },
            ],
            "first": 2,
          }
        `);
      } else if (queryName === "GetUsers") {
        expect(req.query).toMatchInlineSnapshot(`
          "query GetUsers ($first: Int!, $filter: [undefined!]!) {
            users(first: $first, filter: $filter) {
              pageInfo {
                hasNextPage
                endCursor
              }
              edges {
                node {
                  id
                  name
                  email
                  profilePicture {
                    url
                    fileName
                    mimeType
                    byteSize
                  }
                  roles {
                    key
                    name
                  }
                  createdAt
                  updatedAt
                }
              }
            }
          }"
        `);
        expect(req.variables).toMatchInlineSnapshot(`
          {
            "filter": [
              {
                "updatedAt": {
                  "greaterThan": "2024-01-01T00:00:00Z",
                },
              },
            ],
            "first": 2,
          }
        `);
      }
    }
  );
});

test("in progress incremental sync with more pages of data", async () => {
  await withMockedExampleData(
    {
      posts: {
        edges: [
          {
            node: {
              id: "8",
              title: "Hello, world 8!",
              content: { markdown: "Hello, world 8!" },
              published: true,
              authorId: "1",
              createdAt: "2025-01-12T00:00:00Z",
              updatedAt: "2025-01-12T00:00:00Z",
            },
          },
          {
            node: {
              id: "9",
              title: "Hello, world 9!",
              content: { markdown: "Hello, world 9!" },
              published: true,
              authorId: "1",
              createdAt: "2025-01-14T00:00:00Z",
              updatedAt: "2025-01-14T00:00:00Z",
            },
          },
        ],
        pageInfo: { hasNextPage: true, endCursor: "p9" },
      },
      comments: {
        edges: [
          {
            node: {
              id: "7",
              content: { markdown: "Hello, world 7!" },
              postId: "8",
              commenterId: "1",
              createdAt: "2025-01-13T00:00:00Z",
              updatedAt: "2025-01-13T00:00:00Z",
            },
          },
        ],
        pageInfo: { hasNextPage: false, endCursor: "c7" },
      },
      users: {
        edges: [],
        pageInfo: { hasNextPage: false, endCursor: null },
      },
    },
    async () => {
      const result = await fivetran({
        post_comments: {
          inProcessSync: {
            cursor: "c5",
            hasMore: true,
            maxUpdatedAt: "2025-01-11T00:00:00Z",
          },
          maxUpdatedAt: "2025-01-06T00:00:00Z",
        },
        posts: {
          inProcessSync: {
            cursor: "p7",
            hasMore: true,
            maxUpdatedAt: "2025-01-11T00:00:00Z",
          },
          maxUpdatedAt: "2025-01-09T00:00:00Z",
        },
        users: {
          inProcessSync: {
            cursor: null,
            hasMore: false,
            maxUpdatedAt: null,
          },
          maxUpdatedAt: "2024-01-01T00:00:00Z",
        },
      });
      expect(result).toMatchInlineSnapshot(`
        {
          "delete": {},
          "hasMore": true,
          "insert": {
            "post_comments": [
              {
                "commenterId": "1",
                "content": {
                  "markdown": "Hello, world 7!",
                },
                "createdAt": "2025-01-13T00:00:00Z",
                "id": "7",
                "postId": "8",
                "updatedAt": "2025-01-13T00:00:00Z",
              },
            ],
            "posts": [
              {
                "authorId": "1",
                "content": {
                  "markdown": "Hello, world 8!",
                },
                "createdAt": "2025-01-12T00:00:00Z",
                "id": "8",
                "published": true,
                "title": "Hello, world 8!",
                "updatedAt": "2025-01-12T00:00:00Z",
              },
              {
                "authorId": "1",
                "content": {
                  "markdown": "Hello, world 9!",
                },
                "createdAt": "2025-01-14T00:00:00Z",
                "id": "9",
                "published": true,
                "title": "Hello, world 9!",
                "updatedAt": "2025-01-14T00:00:00Z",
              },
            ],
          },
          "schema": {
            "post_comments": {
              "primary_key": [
                "id",
              ],
            },
            "posts": {
              "primary_key": [
                "id",
              ],
            },
            "users": {
              "primary_key": [
                "id",
              ],
            },
          },
          "state": {
            "post_comments": {
              "inProcessSync": {
                "cursor": "c7",
                "hasMore": false,
                "maxUpdatedAt": "2025-01-13T00:00:00Z",
              },
              "maxUpdatedAt": "2025-01-06T00:00:00Z",
            },
            "posts": {
              "inProcessSync": {
                "cursor": "p9",
                "hasMore": true,
                "maxUpdatedAt": "2025-01-14T00:00:00Z",
              },
              "maxUpdatedAt": "2025-01-09T00:00:00Z",
            },
            "users": {
              "inProcessSync": {
                "cursor": null,
                "hasMore": false,
                "maxUpdatedAt": null,
              },
              "maxUpdatedAt": "2024-01-01T00:00:00Z",
            },
          },
        }
      `);
    },
    (queryName, req) => {
      expect(queryName).not.toBe("GetUsers");

      if (queryName === "GetPosts") {
        expect(req.query).toMatchInlineSnapshot(`
          "query GetPosts ($first: Int!, $filter: [undefined!]!, $after: String) {
            posts(first: $first, filter: $filter, after: $after) {
              pageInfo {
                hasNextPage
                endCursor
              }
              edges {
                node {
                  id
                  title
                  content {
                    markdown
                  }
                  published
                  authorId
                  createdAt
                  updatedAt
                }
              }
            }
          }"
        `);
        expect(req.variables).toMatchInlineSnapshot(`
          {
            "after": "p7",
            "filter": [
              {
                "updatedAt": {
                  "greaterThan": "2025-01-09T00:00:00Z",
                },
              },
            ],
            "first": 2,
          }
        `);
      } else if (queryName === "GetPostComments") {
        expect(req.query).toMatchInlineSnapshot(`
          "query GetPostComments ($first: Int!, $filter: [undefined!]!, $after: String) {
            post {
              comments(first: $first, filter: $filter, after: $after) {
                pageInfo {
                  hasNextPage
                  endCursor
                }
                edges {
                  node {
                    id
                    content {
                      markdown
                    }
                    postId
                    commenterId
                    createdAt
                    updatedAt
                  }
                }
              }
            }
          }"
        `);
        expect(req.variables).toMatchInlineSnapshot(`
          {
            "after": "c5",
            "filter": [
              {
                "updatedAt": {
                  "greaterThan": "2025-01-06T00:00:00Z",
                },
              },
            ],
            "first": 2,
          }
        `);
      }
    }
  );
});

test("in progress incremental sync with no more pages of data", async () => {
  await withMockedExampleData(
    {
      posts: {
        edges: [
          {
            node: {
              id: "10",
              title: "Hello, world 10!",
              content: { markdown: "Hello, world 10!" },
              published: true,
              authorId: "1",
              createdAt: "2025-01-15T00:00:00Z",
              updatedAt: "2025-01-15T00:00:00Z",
            },
          },
        ],
        pageInfo: { hasNextPage: false, endCursor: "p10" },
      },
    },
    async () => {
      const result = await fivetran({
        post_comments: {
          inProcessSync: {
            cursor: "c7",
            hasMore: false,
            maxUpdatedAt: "2025-01-13T00:00:00Z",
          },
          maxUpdatedAt: "2025-01-06T00:00:00Z",
        },
        posts: {
          inProcessSync: {
            cursor: "p9",
            hasMore: true,
            maxUpdatedAt: "2025-01-14T00:00:00Z",
          },
          maxUpdatedAt: "2025-01-09T00:00:00Z",
        },
        users: {
          inProcessSync: {
            cursor: null,
            hasMore: false,
            maxUpdatedAt: null,
          },
          maxUpdatedAt: "2024-01-01T00:00:00Z",
        },
      });
      expect(result).toMatchInlineSnapshot(`
        {
          "delete": {},
          "hasMore": false,
          "insert": {
            "posts": [
              {
                "authorId": "1",
                "content": {
                  "markdown": "Hello, world 10!",
                },
                "createdAt": "2025-01-15T00:00:00Z",
                "id": "10",
                "published": true,
                "title": "Hello, world 10!",
                "updatedAt": "2025-01-15T00:00:00Z",
              },
            ],
          },
          "schema": {
            "post_comments": {
              "primary_key": [
                "id",
              ],
            },
            "posts": {
              "primary_key": [
                "id",
              ],
            },
            "users": {
              "primary_key": [
                "id",
              ],
            },
          },
          "state": {
            "post_comments": {
              "maxUpdatedAt": "2025-01-13T00:00:00Z",
            },
            "posts": {
              "maxUpdatedAt": "2025-01-15T00:00:00Z",
            },
            "users": {
              "maxUpdatedAt": "2024-01-01T00:00:00Z",
            },
          },
        }
      `);
    },
    (queryName, req) => {
      expect(queryName).not.toBe("GetUsers");
      expect(queryName).not.toBe("GetPostComments");

      if (queryName === "GetPosts") {
        expect(req.query).toMatchInlineSnapshot(`
          "query GetPosts ($first: Int!, $filter: [undefined!]!, $after: String) {
            posts(first: $first, filter: $filter, after: $after) {
              pageInfo {
                hasNextPage
                endCursor
              }
              edges {
                node {
                  id
                  title
                  content {
                    markdown
                  }
                  published
                  authorId
                  createdAt
                  updatedAt
                }
              }
            }
          }"
        `);
        expect(req.variables).toMatchInlineSnapshot(`
          {
            "after": "p9",
            "filter": [
              {
                "updatedAt": {
                  "greaterThan": "2025-01-09T00:00:00Z",
                },
              },
            ],
            "first": 2,
          }
        `);
      }
    }
  );
});
