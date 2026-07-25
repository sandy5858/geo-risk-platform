# Install packages
brew install kind kubectl helm
brew install kafka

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