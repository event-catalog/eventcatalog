---
sidebar_position: 4
keywords:
- EventCatalog data stores
- change data capture
- CDC
- storage notifications
- sink connectors
- sends
- receives
sidebar_label: Send and receive messages
title: Send and receive messages from data stores
description: Document the messages that a data store sends or receives, for example change data capture, storage notifications and sink connectors.
---

import AddedIn from '@site/src/components/MDX/AddedIn';

<AddedIn version="5.24.0" />

A data store can send and receive messages ([events](/docs/development/guides/resources/messages/message-types/events), [commands](/docs/development/guides/resources/messages/message-types/commands) and [queries](/docs/development/guides/resources/messages/message-types/queries)), the same as a [service](/docs/development/guides/resources/services/add-resources-to-services/add-messages-to-services).

Use this when the data store is the producer or the consumer of a message, and no service does the work. Common examples are:

- **Change data capture (CDC)**: A tool reads the changes in a database and publishes an event for each changed row. For example, Debezium or DynamoDB Streams.
- **Storage notifications**: An object store sends an event when an object changes. For example, Amazon S3 sends an `ObjectCreated` notification.
- **Sink connectors**: A connector reads messages from a topic and loads them into a data store. For example, a Kafka sink connector loads a topic into Snowflake.

:::info Sends and receives, or reads and writes?
Use [`writesTo` and `readsFrom`](/docs/development/guides/resources/data/add-read-write-relationships) on a service when the service reads data from a data store or writes data to it. Use `sends` and `receives` on the data store when the data store produces or consumes a message.
:::

## Add the messages that a data store sends

Add a `sends` array to the frontmatter of the data store. Each entry has the `id` of a message.

This example shows an S3 bucket that sends a `review-media-uploaded` event for each new object.

```md title="/containers/review-media-bucket/index.mdx (example)"
---
id: review-media-bucket
name: Review Media Bucket
version: 1.0.0
container_type: objectStore
technology: s3
# Messages this data store sends (produces)
sends:
  # id of the message
  - id: review-media-uploaded
    # (optional) version of the message.
    # If you do not give a version, EventCatalog uses the latest version.
    version: 1.0.0
---
```

![Review Media Bucket diagram. The Review API writes to the bucket, the bucket publishes the Review Media Uploaded event, and the Review Moderation Worker subscribes to the event](../../img/containers/data-store-storage-notification.png)

## Add the messages that a data store receives

Add a `receives` array to the frontmatter of the data store. Each entry has the `id` of a message.

This example shows a Snowflake warehouse. A sink connector loads the `order-completed` event into the warehouse.

```md title="/containers/analytics-warehouse/index.mdx (example)"
---
id: analytics-warehouse
name: Analytics Warehouse
version: 1.0.0
container_type: dataWarehouse
technology: snowflake
# Messages this data store receives (consumes)
receives:
  - id: order-completed
    version: 1.0.0
---
```

Each message in `sends` and `receives` must exist in your catalog. The `version` field supports semver ranges, for example `1.x.x` or `^1.0.0`.

## Route messages through channels

Channels are optional. To show the channel that carries a message, use the same fields as a service:

- Use `to` on a `sends` entry. This is the channel that the data store sends the message to.
- Use `from` on a `receives` entry. This is the channel that the data store receives the message from.

This example shows change data capture. Debezium reads the write-ahead log of the Cart Database. Then it publishes a `cart-row-changed` event to a Kafka topic for each row change.

```md title="/containers/cart-database/index.mdx (example)"
---
id: cart-database
name: Cart Database
version: 1.0.0
container_type: database
technology: postgres@16
sends:
  - id: cart-row-changed
    version: 1.0.0
    to:
      # id of the channel (for example, a Kafka topic)
      - id: shopping.cart-database-cdc
        # (optional) how the channel delivers the message
        delivery_mode: pull
---
```

This example shows a sink connector. The connector reads the `order-row-changed` event from a Kafka topic and loads it into the warehouse.

```md title="/containers/analytics-warehouse/index.mdx (example)"
---
id: analytics-warehouse
name: Analytics Warehouse
version: 1.0.0
container_type: dataWarehouse
technology: snowflake
receives:
  - id: order-row-changed
    version: 1.0.0
    from:
      - id: ordering.order-database-cdc
        delivery_mode: pull
---
```

The diagram shows the full path. The Order Database publishes the event to the Kafka topic, and the warehouse receives it from the topic. The edge into the warehouse uses a custom label.

![Order Row Changed diagram. The Order Database publishes the event, the event routes to the Order Database CDC topic, and the topic connects to the Analytics Warehouse with the label "loads via Snowpipe"](../../img/containers/data-store-cdc-to-sink.png)

Each channel must exist in your catalog. See [Routing messages through channels](/docs/development/guides/resources/messages/message-channels/adding-messages-to-services) to learn more about channels.

### Delivery mode

Each channel entry in `to` and `from` accepts an optional `delivery_mode`. It tells how the channel delivers the message.

| Value | Description |
| ----- | ----------- |
| `push` | The channel pushes the message to the consumer. This is the default value. |
| `pull` | The consumer pulls the message from the channel. For example, a connector that polls a topic or reads a stream. |
| `push-pull` | The channel supports push and pull. |

## Label edges

Use `edge` on a `sends` or `receives` entry to change the text on the diagram edge. The `label` replaces the default text, for example "publishes event". The `description` shows when you hover over the label.

```md title="/containers/cart-database/index.mdx (example)"
---
id: cart-database
# ... other data store frontmatter
sends:
  - id: cart-row-changed
    version: 1.0.0
    edge:
      label: streams cart changes
      description: Debezium reads the write-ahead log and publishes every row change.
    to:
      - id: shopping.cart-database-cdc
---
```

Edge labels on data stores work the same as edge labels on services. See [Label edges](/docs/development/guides/resources/services/add-resources-to-services/add-messages-to-services#label-edges).

## Map received messages to events

A `receives` entry on a data store accepts `triggers`, the same as a service. Use `triggers` to show the events that a received message causes.

```md title="/containers/orders-archive/index.mdx (example)"
---
id: orders-archive
# ... other data store frontmatter
receives:
  - id: archive-orders
    version: 1.0.0
    triggers:
      - id: orders-archived
        version: 1.0.0
        condition: When the archive job completes
---
```

See [Map commands to events](/docs/development/guides/resources/messages/connect-messages/map-commands-to-events) for all the fields.

## Where EventCatalog shows the messages

When a data store sends or receives messages, EventCatalog shows the data store as a producer or a consumer of these messages:

- **Diagrams**: Message, channel, data store, service, system and domain diagrams show the data store as a data store node. The diagrams show the channels and the edge labels.
- **Data store sidebar**: The **Outbound Messages** and **Inbound Messages** sections list the messages. The **Channels** section lists the channels.
- **Message pages**: The producers and consumers of a message include the data stores.
- **Trigger paths and field lineage**: These pages include the data stores that send or receive the message.
- **Schema explorer** and **Resources** pages.
- **[EventCatalog Studio](/docs/development/studio/introduction)**.
- **MCP server and AI tools**: The tools include data stores as producers and consumers of messages. The `analyzeChangeImpact` tool gives the number of affected data stores in `totalDataStoresAffected`.

![Cart Database page. The sidebar shows the Outbound Messages section with Cart Row Changed and the Channels section with Cart Database CDC](../../img/containers/data-store-sidebar-messages.png)

### Data stores on domain diagrams

A domain diagram shows a data store in one location. EventCatalog uses the first rule that applies:

1. The system that lists the data store.
2. The system or domain of the services that write to the data store.
3. The system or domain of the services that read from the data store.
4. Outside of all systems and domains.

An event that a data store sends shows in the same location as the data store.

## Hide the messages in the sidebar

To hide the **Outbound Messages** and **Inbound Messages** sections in the data store sidebar, set `detailsPanel.messages.visible` to `false`.

```md title="/containers/cart-database/index.mdx (example)"
---
id: cart-database
# ... other data store frontmatter
detailsPanel:
  messages:
    visible: false
---
```

## Add messages with the SDK

<AddedIn version="2.35.0" pkg="@eventcatalog/sdk" url="https://github.com/event-catalog/eventcatalog" />

Use the [EventCatalog SDK](/docs/sdk) to add messages to a data store from code. The SDK has three functions:

- `addEventToDataStore`
- `addCommandToDataStore`
- `addQueryToDataStore`

Each function has these arguments:

1. The `id` of the data store.
2. The direction: `'sends'` or `'receives'`.
3. The message: `id`, `version` and the optional `to`, `from` and `edge` fields.
4. (Optional) The version of the data store. If you do not give a version, the SDK uses the latest version.

```ts title="example.ts"
import utils from '@eventcatalog/sdk';

const { addEventToDataStore } = utils('/path/to/eventcatalog');

// The orders database sends a change event for each changed row
await addEventToDataStore('orders-db', 'sends', {
  id: 'OrderRowChanged',
  version: '1.0.0',
  to: [{ id: 'orders.cdc', delivery_mode: 'pull' }],
});

// A sink connector loads OrderPlaced into the warehouse
await addEventToDataStore('analytics-warehouse', 'receives', { id: 'OrderPlaced', version: '1.0.0' });
```

If the data store already has the message with the same `id` and `version`, the SDK does not add it again.

## Federation

[Federation](/docs/federation/overview) includes the `sends` and `receives` fields of data stores. Federation also accepts `delivery_mode` on the channels in `sends[].to` and `receives[].from`.

## Next steps

- [Add read/write relationships](/docs/development/guides/resources/data/add-read-write-relationships)
- [Routing messages through channels](/docs/development/guides/resources/messages/message-channels/adding-messages-to-services)
- [Data stores reference](/docs/development/guides/resources/data/reference)
