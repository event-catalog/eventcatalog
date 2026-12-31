import { describe, expect, it } from "vitest";
import type { Edge, Node } from "@xyflow/react";
import { hideMessageNodes, hideNodes } from "./hide-messages";

const node = (id: string, type: string, name?: string): Node => ({
  id,
  type,
  position: { x: 0, y: 0 },
  data: name ? { message: { id, name } } : {},
});

const edge = (source: string, target: string): Edge => ({
  id: `${source}-${target}`,
  source,
  target,
});

describe("hideMessageNodes", () => {
  it("removes message nodes and connects producers directly to consumers", () => {
    const { nodes, edges } = hideMessageNodes(
      [
        node("OrderService", "services"),
        node("OrderPlaced", "events", "Order Placed"),
        node("PaymentService", "services"),
      ],
      [
        edge("OrderService", "OrderPlaced"),
        edge("OrderPlaced", "PaymentService"),
      ],
    );

    expect(nodes.map((n) => n.id)).toEqual(["OrderService", "PaymentService"]);
    expect(edges).toHaveLength(1);
    expect(edges[0]).toMatchObject({
      source: "OrderService",
      target: "PaymentService",
      label: "publishes\nOrder Placed",
    });
  });

  it("removes an agent's tools, keeping the agent and what it receives", () => {
    const { nodes, edges } = hideMessageNodes(
      [
        node("OrderService", "services"),
        node("OrderCancelled", "events", "Order Cancelled"),
        node("SupportAgent", "agents"),
        node("WebSearch", "agentTool"),
      ],
      [
        edge("OrderService", "OrderCancelled"),
        edge("OrderCancelled", "SupportAgent"),
        edge("SupportAgent", "WebSearch"),
      ],
    );

    expect(nodes.map((n) => n.id)).toEqual(["OrderService", "SupportAgent"]);
    expect(edges.map((e) => `${e.source}->${e.target}`)).toEqual([
      "OrderService->SupportAgent",
    ]);
  });

  it("removes channels and follows routed channels to the consumer", () => {
    const { nodes, edges } = hideMessageNodes(
      [
        node("ProductPublisher", "services"),
        node("ProductCreated", "events", "Product Created"),
        node("product-events", "channels"),
        node("search-product-events", "channels"),
        node("search-indexer-queue", "channels"),
        node("SearchIndexer", "services"),
      ],
      [
        edge("ProductPublisher", "ProductCreated"),
        edge("ProductCreated", "product-events"),
        edge("product-events", "search-product-events"),
        edge("search-product-events", "search-indexer-queue"),
        edge("search-indexer-queue", "SearchIndexer"),
      ],
    );

    expect(nodes.map((n) => n.id)).toEqual([
      "ProductPublisher",
      "SearchIndexer",
    ]);
    expect(edges).toHaveLength(1);
    expect(edges[0]).toMatchObject({
      source: "ProductPublisher",
      target: "SearchIndexer",
      // One route through three channels: where it starts and ends, the channel between counted
      label:
        "publishes\nProduct Created\nvia product-events\n→ +1 → search-indexer-queue",
    });
  });

  it("says which channel a bridged edge goes through, and its protocol", () => {
    const { edges } = hideMessageNodes(
      [
        node("OrderService", "services"),
        node("OrderPlaced", "events", "Order Placed"),
        {
          id: "orders-topic",
          type: "channels",
          position: { x: 0, y: 0 },
          data: { channel: { name: "orders", protocols: ["kafka"] } },
        },
        node("PaymentService", "services"),
      ],
      [
        edge("OrderService", "OrderPlaced"),
        edge("OrderPlaced", "orders-topic"),
        edge("orders-topic", "PaymentService"),
      ],
    );

    expect(edges[0].label).toBe("publishes\nOrder Placed\nvia orders (kafka)");
  });

  it("leaves the channels out of the label with channelRoutes off (L1)", () => {
    const { edges } = hideMessageNodes(
      [
        node("OrderService", "services"),
        node("OrderPlaced", "events", "Order Placed"),
        node("orders-topic", "channels"),
        node("PaymentService", "services"),
      ],
      [
        edge("OrderService", "OrderPlaced"),
        edge("OrderPlaced", "orders-topic"),
        edge("orders-topic", "PaymentService"),
      ],
      { channelRoutes: false },
    );

    expect(edges[0].label).toBe("publishes\nOrder Placed");
  });

  it("counts every route into the same channel", () => {
    // Either topic, then the same queue: two routes (which one is walked first doesn't matter)
    const { edges } = hideMessageNodes(
      [
        node("OrderService", "services"),
        node("OrderPlaced", "events", "Order Placed"),
        node("topic-a", "channels"),
        node("topic-b", "channels"),
        node("queue", "channels"),
        node("PaymentService", "services"),
      ],
      [
        edge("OrderService", "OrderPlaced"),
        edge("OrderPlaced", "topic-a"),
        edge("OrderPlaced", "topic-b"),
        edge("topic-a", "queue"),
        edge("topic-b", "queue"),
        edge("queue", "PaymentService"),
      ],
    );

    expect(edges).toHaveLength(1);
    expect(edges[0].label).toBe("publishes\nOrder Placed\nvia 3 channels");
  });

  it("doesn't loop through channels that route back into each other", () => {
    const { edges } = hideMessageNodes(
      [
        node("OrderService", "services"),
        node("OrderPlaced", "events", "Order Placed"),
        node("topic-a", "channels"),
        node("topic-b", "channels"),
        node("PaymentService", "services"),
      ],
      [
        edge("OrderService", "OrderPlaced"),
        edge("OrderPlaced", "topic-a"),
        edge("topic-a", "topic-b"),
        edge("topic-b", "topic-a"),
        edge("topic-b", "PaymentService"),
      ],
    );

    expect(edges[0].label).toBe(
      "publishes\nOrder Placed\nvia topic-a\n→ topic-b",
    );
  });

  it("merges multiple messages between the same nodes into one edge", () => {
    const { edges } = hideMessageNodes(
      [
        node("OrderService", "services"),
        node("OrderPlaced", "events", "Order Placed"),
        node("GetPayment", "queries", "Get Payment"),
        node("PaymentService", "services"),
      ],
      [
        edge("OrderService", "OrderPlaced"),
        edge("OrderPlaced", "PaymentService"),
        edge("OrderService", "GetPayment"),
        edge("GetPayment", "PaymentService"),
      ],
    );

    expect(edges).toHaveLength(1);
    expect(edges[0].label).toBe("sends\n2 messages");
  });

  it("labels the edge with the type of messages sent", () => {
    const { edges } = hideMessageNodes(
      [
        node("OrderService", "services"),
        node("CreatePayment", "commands", "Create Payment"),
        node("RefundPayment", "commands", "Refund Payment"),
        node("PaymentService", "services"),
      ],
      [
        edge("OrderService", "CreatePayment"),
        edge("CreatePayment", "PaymentService"),
        edge("OrderService", "RefundPayment"),
        edge("RefundPayment", "PaymentService"),
      ],
    );

    expect(edges[0].label).toBe("invokes\n2 commands");
  });

  it("drops messages that have no consumers", () => {
    const { nodes, edges } = hideMessageNodes(
      [
        node("OrderService", "services"),
        node("OrderPlaced", "events", "Order Placed"),
      ],
      [edge("OrderService", "OrderPlaced")],
    );

    expect(nodes.map((n) => n.id)).toEqual(["OrderService"]);
    expect(edges).toEqual([]);
  });

  describe("when messages share a channel", () => {
    const receiver = (
      id: string,
      receives: unknown[] | undefined,
      type = "services",
    ): Node => ({
      id,
      type,
      position: { x: 0, y: 0 },
      data: {
        [{ services: "service", agents: "agent" }[type] ?? "data"]: {
          id,
          receives,
        },
      },
    });
    const connections = (edges: Edge[]) =>
      edges.map(({ source, target, label }) => [source, target, label]);

    // ReviewService sends ReviewSubmitted and WishlistService sends WishlistShared, through the same channel
    const senders = [
      node("ReviewService", "services"),
      node("WishlistService", "services"),
      node("ReviewSubmitted", "events", "Review Submitted"),
      node("WishlistShared", "events", "Wishlist Shared"),
      node("bus", "channels"),
    ];
    const sent = [
      edge("ReviewService", "ReviewSubmitted"),
      edge("WishlistService", "WishlistShared"),
      edge("ReviewSubmitted", "bus"),
      edge("WishlistShared", "bus"),
    ];

    it("connects a sender only to the services that receive its messages", () => {
      const { edges } = hideMessageNodes(
        [
          ...senders,
          receiver("ModerationService", [{ id: "ReviewSubmitted" }]),
          receiver("RecommendationService", [{ id: "WishlistShared" }]),
        ],
        [
          ...sent,
          edge("bus", "ModerationService"),
          edge("bus", "RecommendationService"),
        ],
      );

      expect(connections(edges)).toEqual([
        [
          "ReviewService",
          "ModerationService",
          "publishes\nReview Submitted\nvia bus",
        ],
        [
          "WishlistService",
          "RecommendationService",
          "publishes\nWishlist Shared\nvia bus",
        ],
      ]);
    });

    it("labels the edge with only the messages the receiver takes", () => {
      const { edges } = hideMessageNodes(
        [
          node("ReviewService", "services"),
          node("ReviewSubmitted", "events", "Review Submitted"),
          node("ReviewRemoved", "events", "Review Removed"),
          node("bus", "channels"),
          receiver("ModerationService", [{ id: "ReviewSubmitted" }]),
        ],
        [
          edge("ReviewService", "ReviewSubmitted"),
          edge("ReviewService", "ReviewRemoved"),
          edge("ReviewSubmitted", "bus"),
          edge("ReviewRemoved", "bus"),
          edge("bus", "ModerationService"),
        ],
      );

      expect(connections(edges)).toEqual([
        [
          "ReviewService",
          "ModerationService",
          "publishes\nReview Submitted\nvia bus",
        ],
      ]);
    });

    it("follows messages through channels that route to each other", () => {
      const { edges } = hideMessageNodes(
        [
          ...senders,
          node("queue", "channels"),
          receiver("ModerationService", [{ id: "ReviewSubmitted" }]),
        ],
        [...sent, edge("bus", "queue"), edge("queue", "ModerationService")],
      );

      expect(connections(edges)).toEqual([
        [
          "ReviewService",
          "ModerationService",
          "publishes\nReview Submitted\nvia bus\n→ queue",
        ],
      ]);
    });

    it("checks each message of a message group", () => {
      const message = (id: string, name: string) => ({
        message: { collection: "events", data: { id, name } },
      });
      const { edges } = hideMessageNodes(
        [
          node("ReviewService", "services"),
          {
            id: "review-messages",
            type: "messageGroup",
            position: { x: 0, y: 0 },
            data: {
              messages: [
                message("ReviewSubmitted", "Review Submitted"),
                message("ReviewRemoved", "Review Removed"),
              ],
            },
          },
          node("bus", "channels"),
          receiver("ModerationService", [{ id: "ReviewRemoved" }]),
          receiver("RecommendationService", [{ id: "WishlistShared" }]),
        ],
        [
          edge("ReviewService", "review-messages"),
          edge("review-messages", "bus"),
          edge("bus", "ModerationService"),
          edge("bus", "RecommendationService"),
        ],
      );

      expect(connections(edges)).toEqual([
        [
          "ReviewService",
          "ModerationService",
          "publishes\nReview Removed\nvia bus",
        ],
      ]);
    });

    it.each(["agents", "data"])("checks what %s receive", (type) => {
      const { edges } = hideMessageNodes(
        [...senders, receiver("Receiver", [{ id: "WishlistShared" }], type)],
        [...sent, edge("bus", "Receiver")],
      );

      expect(edges.map((e) => e.source)).toEqual(["WishlistService"]);
    });

    it("reads the messages of a catalog entry, whose own ids include the version", () => {
      const { edges } = hideMessageNodes(
        [
          ...senders,
          receiver("ModerationService", [
            {
              id: "ReviewSubmitted-1.0.0",
              collection: "events",
              data: { id: "ReviewSubmitted", version: "1.0.0" },
            },
          ]),
        ],
        [...sent, edge("bus", "ModerationService")],
      );

      expect(edges.map((e) => e.source)).toEqual(["ReviewService"]);
    });

    it.each([
      ["has no list of", undefined],
      ["has an empty list of", []],
    ])(
      "stays connected to a receiver that %s messages it receives",
      (_, receives) => {
        const { edges } = hideMessageNodes(
          [...senders, receiver("ModerationService", receives)],
          [...sent, edge("bus", "ModerationService")],
        );

        expect(edges.map((e) => e.source)).toEqual([
          "ReviewService",
          "WishlistService",
        ]);
      },
    );
  });

  it("returns the graph untouched when there are no messages", () => {
    const nodes = [node("OrderService", "services")];
    const edges: Edge[] = [];
    const result = hideMessageNodes(nodes, edges);

    expect(result.nodes).toBe(nodes);
    expect(result.edges).toBe(edges);
  });
});

describe("hideNodes", () => {
  const graph = {
    nodes: [
      node("OrderService", "services"),
      node("OrderPlaced", "events", "Order Placed"),
      node("PaymentService", "services"),
      node("OrderDatabase", "data"),
    ],
    edges: [
      {
        ...edge("OrderService", "OrderPlaced"),
        data: {
          route: {
            points: [
              { x: 100, y: 50 },
              { x: 200, y: 50 },
            ],
            source: { x: 0, y: 0 },
          },
        },
      },
      {
        ...edge("OrderPlaced", "PaymentService"),
        data: {
          route: {
            points: [
              { x: 300, y: 60 },
              { x: 400, y: 60 },
            ],
            target: { x: 400, y: 0 },
          },
        },
      },
      edge("OrderService", "OrderDatabase"),
    ],
  };

  it("keeps the nodes either side of hidden messages connected, along their routes", () => {
    const { nodes, edges } = hideNodes(
      graph.nodes,
      graph.edges,
      (n) => n.type === "events",
    );

    expect(nodes.map((n) => n.id)).not.toContain("OrderPlaced");
    expect(edges.find((e) => e.target === "PaymentService")).toMatchObject({
      source: "OrderService",
      label: "publishes\nOrder Placed",
      data: {
        route: {
          points: [
            { x: 100, y: 50 },
            { x: 200, y: 50 },
            { x: 300, y: 60 },
            { x: 400, y: 60 },
          ],
          // Where the message was
          label: { x: 250, y: 55 },
          source: { x: 0, y: 0 },
          target: { x: 400, y: 0 },
        },
      },
    });
  });

  it("removes the edges of other hidden nodes", () => {
    const { nodes, edges } = hideNodes(
      graph.nodes,
      graph.edges,
      (n) => n.type === "data",
    );

    expect(nodes.map((n) => n.id)).not.toContain("OrderDatabase");
    expect(edges.map((e) => e.id)).toEqual([
      "OrderService-OrderPlaced",
      "OrderPlaced-PaymentService",
    ]);
  });

  it("keeps bridged edges crossing domains when an edge they replace did", () => {
    const { edges } = hideNodes(
      graph.nodes,
      graph.edges.map((e) =>
        e.target === "PaymentService"
          ? { ...e, data: { ...e.data, crossDomain: true } }
          : e,
      ),
      (n) => n.type === "events",
    );

    expect(
      edges.find((e) => e.target === "PaymentService")?.data,
    ).toMatchObject({ crossDomain: true });
  });
});
