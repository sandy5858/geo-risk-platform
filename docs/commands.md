# Install packages
brew install kind kubectl helm
brew install kafka redis
brew install postgresql@16
echo 'export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
brew install cloudflared

# Create KIND cluster 
kind create cluster --config infra/kind/cluster.yaml

# Add bitnami repo which has the kafka helm chart
helm repo add bitnami https://charts.bitnami.com/bitnami
helm repo update
helm repo list

# See the current context is set to which kubernetes cluster where the helm will deploy the kubernetes resources for kafka 
kubectl config current-context
Output: kind-weather-platform

_________________________________________________________
# Install kafka helm chart

helm install kafka bitnami/kafka \
    -f infra/kafka/values.yaml
            OR
helm install kafka bitnami/kafka \     
  --version 32.4.3 \
  -f infra/kafka/values.yaml

NAME: kafka
LAST DEPLOYED: Sun Jul 19 18:19:35 2026
NAMESPACE: default
STATUS: deployed
REVISION: 1
DESCRIPTION: Install complete
TEST SUITE: None
NOTES:
CHART NAME: kafka
CHART VERSION: 32.4.3
APP VERSION: 4.0.0

⚠ WARNING: Since August 28th, 2025, only a limited subset of images/charts are available for free.
    Subscribe to Bitnami Secure Images to receive continued support and security updates.
    More info at https://bitnami.com and https://github.com/bitnami/containers/issues/83267

** Please be patient while the chart is being deployed **

Kafka can be accessed by consumers via port 9092 on the following DNS name from within your cluster:

    kafka.default.svc.cluster.local

Each Kafka broker can be accessed by producers via port 9092 on the following DNS name(s) from within your cluster:

    kafka-controller-0.kafka-controller-headless.default.svc.cluster.local:9092
    kafka-broker-0.kafka-broker-headless.default.svc.cluster.local:9092
    kafka-broker-1.kafka-broker-headless.default.svc.cluster.local:9092

To create a pod that you can use as a Kafka client run the following commands:

    kubectl run kafka-client --restart='Never' --image docker.io/bitnamilegacy/kafka:4.0.0-debian-12-r10 --namespace default --command -- sleep infinity
    kubectl exec --tty -i kafka-client --namespace default -- bash

    PRODUCER:
        kafka-console-producer.sh \
            --bootstrap-server kafka.default.svc.cluster.local:9092 \
            --topic test

    CONSUMER:
        kafka-console-consumer.sh \
            --bootstrap-server kafka.default.svc.cluster.local:9092 \
            --topic test \
            --from-beginning

WARNING: There are "resources" sections in the chart not set. Using "resourcesPreset" is not recommended for production. For production installations, please set the following values according to your workload needs:
  - broker.resources
  - controller.resources
  - defaultInitContainers.prepareConfig.resources
+info https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/

⚠ SECURITY WARNING: Original containers have been substituted. This Helm chart was designed, tested, and validated on multiple platforms using a specific set of Bitnami and Tanzu Application Catalog containers. Substituting other containers is likely to cause degraded security and performance, broken chart features, and missing environment variables.

Substituted images detected:
  - docker.io/bitnamilegacy/kafka:4.0.0-debian-12-r10

⚠ WARNING: Original containers have been substituted for unrecognized ones. Deploying this chart with non-standard containers is likely to cause degraded security and performance, broken chart features, and missing environment variables.

Unrecognized images:
  - docker.io/bitnamilegacy/kafka:4.0.0-debian-12-r10

_________________________________________________________

# List pods with corresponding nodes
kubectl get pods -o wide

# Describe a pod
kubectl describe pod kafka-controller-0    

# List helm charts installed
helm ls -A

# Uninstall helm chart
helm uninstall kafka

helm show values bitnami/kafka --version 32.4.3 | grep -A10 "image:"

helm template kafka bitnami/kafka \
  --version 32.4.3 \
  -f values.yaml | grep "image:"


# Get inside KIND node and check containers and exit
1. docker exec -it weather-platform-worker bash
2. ctr -n k8s.io containers list
3. exit

# Check kafka controller quorum
kubectl exec -it kafka-controller-0 -- \
kafka-metadata-quorum.sh \
--bootstrap-controller localhost:9093 \
describe --status

# Create Kafka Client
kubectl run kafka-client \
  --restart='Never' \
  --image=docker.io/bitnamilegacy/kafka:4.0.0-debian-12-r10 \
  --command -- sleep infinity

# Connect to Kafka Client
kubectl exec -it kafka-client -- bash

# List topics inside the kafka client pod
kafka-topics.sh \
  --bootstrap-server kafka.default.svc.cluster.local:9092 \
  --list

# Create topic
kafka-topics.sh \
  --bootstrap-server kafka.default.svc.cluster.local:9092 \
  --create \
  --topic geo_coordinate_stream \
  --partitions 3 \
  --replication-factor 2

kafka-topics.sh \
  --bootstrap-server kafka.default.svc.cluster.local:9092 \
  --create \
  --topic weather_observation_stream \
  --partitions 3 \
  --replication-factor 2

# Describe topic details
kafka-topics.sh \
  --bootstrap-server kafka.default.svc.cluster.local:9092 \
  --describe \
  --topic geo_coordinate_stream 

# Check node ids assigned to brokers and controllers
kubectl exec -it kafka-broker-1 -- cat /opt/bitnami/kafka/config/server.properties | grep node.id

# Start producer and send message
kafka-console-producer.sh \
  --bootstrap-server kafka.default.svc.cluster.local:9092 \
  --topic geo_coordinate_stream \
  --property parse.key=true \
  --property key.separator=:

The important options are:
parse.key=true → tells the producer to split each line into a key and a value.
key.separator=: → uses : as the separator.

Message:
845b5d1ffffffff:{"h3":"845b5d1ffffffff","lat":12.97,"lon":77.59,"date":"2026-06-18"}

Exit: ^C

# Start consumer
kafka-console-consumer.sh \
  --bootstrap-server kafka.default.svc.cluster.local:9092 \
  --topic geo_coordinate_stream \
  --from-beginning \
  --property print.key=true \
  --property key.separator=" => "

Output:
845b5d1ffffffff => {"h3":"845b5d1ffffffff","lat":12.97,"lon":77.59,"date":"2026-06-18"}

Exit: ^C

# Delete topic
kafka-topics.sh \
  --bootstrap-server kafka.default.svc.cluster.local:9092 \
  --delete \
  --topic geo_coordinate_stream

_________________________________________________________
# Install Redis helm chart

helm install redis bitnami/redis -f infra/redis/values.yaml

NAME: redis
LAST DEPLOYED: Mon Jul 27 18:17:04 2026
NAMESPACE: default
STATUS: deployed
REVISION: 1
DESCRIPTION: Install complete
TEST SUITE: None
NOTES:
CHART NAME: redis
CHART VERSION: 27.0.17
APP VERSION: 8.8.1

⚠ WARNING: Since August 28th, 2025, only a limited subset of images/charts are available for free.
    Subscribe to Bitnami Secure Images to receive continued support and security updates.
    More info at https://bitnami.com and https://github.com/bitnami/containers/issues/83267

** Please be patient while the chart is being deployed **

Redis(R) can be accessed via port 6379 on the following DNS name from within your cluster:

    redis-master.default.svc.cluster.local

To connect to your Redis(R) server:

1. Run a Redis(R) pod that you can use as a client:

   kubectl run --namespace default redis-client --restart='Never'  --image registry-1.docker.io/bitnami/redis:latest --command -- sleep infinity

   Use the following command to attach to the pod:

   kubectl exec --tty -i redis-client \
   --namespace default -- bash

2. Connect using the Redis(R) CLI:
   redis-cli -h redis-master

To connect to your database from outside the cluster execute the following commands:

    kubectl port-forward --namespace default svc/redis-master 6379:6379 &
    redis-cli -h 127.0.0.1 -p 6379
WARNING: Rolling tag detected (bitnami/redis:latest), please note that it is strongly recommended to avoid using rolling tags in a production environment.
+info https://techdocs.broadcom.com/us/en/vmware-tanzu/bitnami-secure-images/bitnami-secure-images/services/bsi-doc/apps-tutorials-understand-rolling-tags-containers-index.html
WARNING: Rolling tag detected (bitnami/redis-sentinel:latest), please note that it is strongly recommended to avoid using rolling tags in a production environment.
+info https://techdocs.broadcom.com/us/en/vmware-tanzu/bitnami-secure-images/bitnami-secure-images/services/bsi-doc/apps-tutorials-understand-rolling-tags-containers-index.html
WARNING: Rolling tag detected (bitnami/redis-exporter:latest), please note that it is strongly recommended to avoid using rolling tags in a production environment.
+info https://techdocs.broadcom.com/us/en/vmware-tanzu/bitnami-secure-images/bitnami-secure-images/services/bsi-doc/apps-tutorials-understand-rolling-tags-containers-index.html
WARNING: Rolling tag detected (bitnami/os-shell:latest), please note that it is strongly recommended to avoid using rolling tags in a production environment.
+info https://techdocs.broadcom.com/us/en/vmware-tanzu/bitnami-secure-images/bitnami-secure-images/services/bsi-doc/apps-tutorials-understand-rolling-tags-containers-index.html
WARNING: Rolling tag detected (bitnami/os-shell:latest), please note that it is strongly recommended to avoid using rolling tags in a production environment.
+info https://techdocs.broadcom.com/us/en/vmware-tanzu/bitnami-secure-images/bitnami-secure-images/services/bsi-doc/apps-tutorials-understand-rolling-tags-containers-index.html

_________________________________________________________

# Create Redis client
kubectl run --namespace default redis-client --restart='Never'  --image registry-1.docker.io/bitnami/redis:latest --command -- sleep infinity

# Delete failed pod
kubectl delete pod redis-client -n default

# Get inside Redis client pod
kubectl exec --tty -i redis-client \
   --namespace default -- bash

Exit: exit

# Connect to Redis cli
Inside client pod: redis-cli -h redis-master
Outside: redis-cli -h 127.0.0.1 -p 6379

Exit: exit

# Port forwarding
kubectl port-forward --namespace default svc/redis-master 6379:6379

# List port mappings
ps -ef | grep "kubectl port-forward"

Output:
501 96392 26632   0  6:34PM ttys002    0:00.17 kubectl port-forward --namespace default svc/redis-master 6379:6379

# Kill process to remove port forwarding
kill 96392

# Install Redis on mac
brew install redis

# List all Redis keys
KEYS * 

# Count number of h3 cells
SCARD h3:india:r3

# View all h3 cells
SMEMBERS h3:india:r3

# Check kubernetes services
kubectl get svc

Output:
NAME                        TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)                      AGE
kafka                       ClusterIP   10.96.3.239    <none>        9092/TCP                     12d
kafka-broker-headless       ClusterIP   None           <none>        9094/TCP,9092/TCP            12d
kafka-controller-headless   ClusterIP   None           <none>        9094/TCP,9092/TCP,9093/TCP   12d
kubernetes                  ClusterIP   10.96.0.1      <none>        443/TCP                      13d
redis-headless              ClusterIP   None           <none>        6379/TCP                     4d22h
redis-master                ClusterIP   10.96.58.188   <none>        6379/TCP                     4d22h

# Build docker image for services
docker build -t geo-risk-platform/scheduler:latest ./scheduler

docker build -t geo-risk-platform/weather-retrieval-service:latest ./weather-retrieval-service

docker build -t geo-risk-platform/weather-persistor-service:latest ./weather-persistor-service

docker build -t geo-risk-platform/backend:latest ./backend

# Load docker image to KIND cluster
kind load docker-image geo-risk-platform/scheduler:latest \
  --name weather-platform

kind load docker-image geo-risk-platform/weather-retrieval-service:latest \
  --name weather-platform

kind load docker-image geo-risk-platform/weather-persistor-service:latest \
  --name weather-platform

kind load docker-image geo-risk-platform/backend:latest \
  --name weather-platform

# Get inside KIND node and check images and exit
1. docker exec -it weather-platform-worker bash
2. crictl images
3. exit

# Deploy kubernetes cronjob
kubectl apply -f infra/k8s/scheduler-cronjob.yaml

# Deploy kubernetes deployment
kubectl apply -f infra/k8s/weather-retrieval-service-deployment.yaml

kubectl apply -f infra/k8s/weather-persistor-service-deployment.yaml

kubectl apply -f infra/k8s/backend-deployment.yaml

# Deploy kubernetes service
kubectl apply -f infra/k8s/backend-service.yaml

# List kubernetes cronjobs
kubectl get cronjobs

# Create kubernetes job out of the cronjob to test
kubectl create job \
  --from=cronjob/geo-scheduler \
  geo-scheduler-test

# Check the job logs
kubectl logs -f job/geo-scheduler-test

Output:
{"level":"WARN","timestamp":"2026-08-03T07:01:50.852Z","logger":"kafkajs","message":"KafkaJS v2.0.0 switched default partitioner. To retain the same partitioning behavior as in previous versions, create the producer with the option \"createPartitioner: Partitioners.LegacyPartitioner\". See the migration guide at https://kafka.js.org/docs/migration-guide-v2.0.0#producer-new-default-partitioner for details. Silence this warning by setting the environment variable \"KAFKAJS_NO_PARTITIONER_WARNING=1\""}
Published 311 messages.

# Check backend logs
kubectl logs -l app=backend -f

# Delete kubernetes cronjob
kubectl delete cronjob geo-scheduler

# Delete kubernetes job
kubectl delete job geo-scheduler-test

# Deactivate kubernetes cronjob
kubectl patch cronjob geo-scheduler -p '{"spec":{"suspend":true}}'

# Re-activate kubernetes cronjob
kubectl patch cronjob geo-scheduler -p '{"spec":{"suspend":false}}'

# View consumer logs and confirm kafka balancing
kubectl logs deployment/weather-retrieval-service --all-pods=true -f

kubectl logs deployment/weather-persistor-service --all-pods=true -f

Output:
[pod/weather-retrieval-service-75569cf845-zppvt/weather-retrieval-service] {"level":"WARN","timestamp":"2026-08-04T14:29:41.562Z","logger":"kafkajs","message":"KafkaJS v2.0.0 switched default partitioner. To retain the same partitioning behavior as in previous versions, create the producer with the option \"createPartitioner: Partitioners.LegacyPartitioner\". See the migration guide at https://kafka.js.org/docs/migration-guide-v2.0.0#producer-new-default-partitioner for details. Silence this warning by setting the environment variable \"KAFKAJS_NO_PARTITIONER_WARNING=1\""}
[pod/weather-retrieval-service-75569cf845-zppvt/weather-retrieval-service] {"level":"INFO","timestamp":"2026-08-04T14:29:41.765Z","logger":"kafkajs","message":"[Consumer] Starting","groupId":"weather-retrieval-service"}
[pod/weather-retrieval-service-75569cf845-zppvt/weather-retrieval-service] {"level":"INFO","timestamp":"2026-08-04T14:29:48.078Z","logger":"kafkajs","message":"[ConsumerGroup] Consumer has joined the group","groupId":"weather-retrieval-service","memberId":"weather-retrieval-service-12cb37b3-65a7-4859-8407-946094f15542","leaderId":"weather-retrieval-service-12cb37b3-65a7-4859-8407-946094f15542","isLeader":true,"memberAssignment":{"geo_coordinate_stream":[1,2]},"groupProtocol":"RoundRobinAssigner","duration":6312}
[pod/weather-retrieval-service-75569cf845-q7jpv/weather-retrieval-service] {"level":"WARN","timestamp":"2026-08-04T14:29:41.562Z","logger":"kafkajs","message":"KafkaJS v2.0.0 switched default partitioner. To retain the same partitioning behavior as in previous versions, create the producer with the option \"createPartitioner: Partitioners.LegacyPartitioner\". See the migration guide at https://kafka.js.org/docs/migration-guide-v2.0.0#producer-new-default-partitioner for details. Silence this warning by setting the environment variable \"KAFKAJS_NO_PARTITIONER_WARNING=1\""}
[pod/weather-retrieval-service-75569cf845-q7jpv/weather-retrieval-service] {"level":"INFO","timestamp":"2026-08-04T14:29:41.743Z","logger":"kafkajs","message":"[Consumer] Starting","groupId":"weather-retrieval-service"}
[pod/weather-retrieval-service-75569cf845-q7jpv/weather-retrieval-service] {"level":"INFO","timestamp":"2026-08-04T14:29:48.078Z","logger":"kafkajs","message":"[ConsumerGroup] Consumer has joined the group","groupId":"weather-retrieval-service","memberId":"weather-retrieval-service-fafd856b-9f97-4637-92e9-4ce43feba5b0","leaderId":"weather-retrieval-service-12cb37b3-65a7-4859-8407-946094f15542","isLeader":false,"memberAssignment":{"geo_coordinate_stream":[0]},"groupProtocol":"RoundRobinAssigner","duration":6334}

# Install postgres helm chart
helm install postgres bitnami/postgresql \
  -f infra/postgres/values.yaml

NAME: postgres
LAST DEPLOYED: Thu Aug  6 19:35:10 2026
NAMESPACE: default
STATUS: deployed
REVISION: 1
DESCRIPTION: Install complete
TEST SUITE: None
NOTES:
CHART NAME: postgresql
CHART VERSION: 18.8.6
APP VERSION: 18.4.0

** Please be patient while the chart is being deployed **

PostgreSQL can be accessed via port 5432 on the following DNS names from within your cluster:

    postgres-postgresql.default.svc.cluster.local - Read/Write connection

To get the password for "postgres" run:

    export POSTGRES_ADMIN_PASSWORD=$(kubectl get secret --namespace default postgres-postgresql -o jsonpath="{.data.postgres-password}" | base64 -d)

To get the password for "weather_user" run:

    export POSTGRES_PASSWORD=$(kubectl get secret --namespace default postgres-postgresql -o jsonpath="{.data.password}" | base64 -d)

To connect to your database run the following command:

    kubectl run postgres-postgresql-client --rm --tty -i --restart='Never' --namespace default --image registry-1.docker.io/bitnami/postgresql:latest --env="PGPASSWORD=$POSTGRES_PASSWORD" \
      --command -- psql --host postgres-postgresql -U weather_user -d weather -p 5432

    > NOTE: If you access the container using bash, make sure that you execute "/opt/bitnami/scripts/postgresql/entrypoint.sh /bin/bash" in order to avoid the error "psql: local user with ID 1001 does not exist"

To connect to your database from outside the cluster execute the following commands:

    kubectl port-forward --namespace default svc/postgres-postgresql 5432:5432 &
    PGPASSWORD="$POSTGRES_PASSWORD" psql --host 127.0.0.1 -U weather_user -d weather -p 5432
WARNING: Rolling tag detected (bitnami/postgresql:latest), please note that it is strongly recommended to avoid using rolling tags in a production environment.
+info https://techdocs.broadcom.com/us/en/vmware-tanzu/bitnami-secure-images/bitnami-secure-images/services/bsi-doc/apps-tutorials-understand-rolling-tags-containers-index.html
WARNING: Rolling tag detected (bitnami/postgres-exporter:latest), please note that it is strongly recommended to avoid using rolling tags in a production environment.
+info https://techdocs.broadcom.com/us/en/vmware-tanzu/bitnami-secure-images/bitnami-secure-images/services/bsi-doc/apps-tutorials-understand-rolling-tags-containers-index.html
WARNING: Rolling tag detected (bitnami/os-shell:latest), please note that it is strongly recommended to avoid using rolling tags in a production environment.
+info https://techdocs.broadcom.com/us/en/vmware-tanzu/bitnami-secure-images/bitnami-secure-images/services/bsi-doc/apps-tutorials-understand-rolling-tags-containers-index.html

WARNING: There are "resources" sections in the chart not set. Using "resourcesPreset" is not recommended for production. For production installations, please set the following values according to your workload needs:
  - primary.resources
  - readReplicas.resources
+info https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/

# Port forwarding for postgres container
kubectl port-forward --namespace default svc/postgres-postgresql 5432:5432

# Connect to postgres from outside
export POSTGRES_PASSWORD=$(kubectl get secret --namespace default postgres-postgresql -o jsonpath="{.data.password}" | base64 -d)

PGPASSWORD="$POSTGRES_PASSWORD" psql --host 127.0.0.1 -U weather_user -d weather -p 5432

# Get postgres generated password (Not recommended to hardcode)
kubectl get secret postgres-postgresql \
  -o jsonpath="{.data.password}" | base64 --decode
echo

# Create postgres table
CREATE TABLE weather_daily (
    h3_cell VARCHAR(16) NOT NULL,
    observation_date DATE NOT NULL,

    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,

    temperature_2m_mean DOUBLE PRECISION NOT NULL,
    relative_humidity_2m_mean DOUBLE PRECISION NOT NULL,
    pressure_msl_mean DOUBLE PRECISION NOT NULL,
    wind_speed_10m_max DOUBLE PRECISION NOT NULL,
    precipitation_sum DOUBLE PRECISION NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (h3_cell, observation_date)
);

# Check created table
\dt

Output:
               List of relations
 Schema |     Name      | Type  |    Owner     
--------+---------------+-------+--------------
 public | weather_daily | table | weather_user
(1 row)

\d weather_daily

Output:
                                  Table "public.weather_daily"
          Column           |           Type           | Collation | Nullable |      Default      
---------------------------+--------------------------+-----------+----------+-------------------
 h3_cell                   | character varying(16)    |           | not null | 
 observation_date          | date                     |           | not null | 
 latitude                  | double precision         |           | not null | 
 longitude                 | double precision         |           | not null | 
 temperature_2m_mean       | double precision         |           | not null | 
 relative_humidity_2m_mean | double precision         |           | not null | 
 pressure_msl_mean         | double precision         |           | not null | 
 wind_speed_10m_max        | double precision         |           | not null | 
 precipitation_sum         | double precision         |           | not null | 
 created_at                | timestamp with time zone |           | not null | CURRENT_TIMESTAMP
 updated_at                | timestamp with time zone |           | not null | CURRENT_TIMESTAMP
Indexes:
    "weather_daily_pkey" PRIMARY KEY, btree (h3_cell, observation_date)

# Run query
SELECT * FROM weather_daily LIMIT 5;
SELECT COUNT(*) FROM weather_daily;

# Create tunnel
cloudflared tunnel --url http://localhost:4173