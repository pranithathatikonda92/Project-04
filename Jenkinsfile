pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        timeout(time: 45, unit: 'MINUTES')
        timestamps()
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    environment {
        AWS_REGION      = 'ap-south-1'
        AWS_ACCOUNT_ID  = '750026323300'
        EKS_CLUSTER     = 'project04-blog-cluster'
        K8S_NAMESPACE   = 'blogapp'

        ECR_BACKEND  = '750026323300.dkr.ecr.ap-south-1.amazonaws.com/project04-blog-backend'
        ECR_FRONTEND = '750026323300.dkr.ecr.ap-south-1.amazonaws.com/project04-blog-frontend'
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm

                script {
                    env.IMAGE_TAG = "${env.BUILD_NUMBER}-${env.GIT_COMMIT.take(7)}"
                    env.BACKEND_IMAGE = "${env.ECR_BACKEND}:${env.IMAGE_TAG}"
                    env.FRONTEND_IMAGE = "${env.ECR_FRONTEND}:${env.IMAGE_TAG}"

                    echo "Building image tag: ${env.IMAGE_TAG}"
                }
            }
        }

        stage('Install Dependencies') {
            steps {
                dir('BlogReact/backend') {
                    sh 'npm ci'
                }

                dir('BlogReact/frontend') {
                    sh 'npm ci'
                }
            }
        }

        stage('Code Quality and Tests') {
            parallel {
                stage('Backend Checks') {
                    steps {
                        dir('BlogReact/backend') {
                            sh 'npm run lint'
                            sh 'npm test -- --runInBand'
                        }
                    }
                }

                stage('Frontend Checks') {
                    steps {
                        dir('BlogReact/frontend') {
                            sh 'npm run lint'
                            sh 'npm run build'
                        }
                    }
                }
            }
        }


        stage('SonarQube Analysis') {
            steps {
                script {
                    def scannerHome = tool 'SonarScanner-Project04'

                    withSonarQubeEnv('SonarQube-Project04') {
                        sh """
                            ${scannerHome}/bin/sonar-scanner \
                              -Dsonar.projectKey=Project04-BlogReact \
                              -Dsonar.projectName='Project 04 - BlogReact' \
                              -Dsonar.sources=BlogReact/backend/src,BlogReact/frontend/src \
                              -Dsonar.tests=BlogReact/backend/tests \
                              -Dsonar.test.inclusions=**/*.test.js,**/*.spec.js \
                              -Dsonar.javascript.lcov.reportPaths=BlogReact/backend/coverage/lcov.info \
                              -Dsonar.exclusions=**/node_modules/**,**/dist/**,**/coverage/**
                        """
                    }
                }
            }
        }

        stage('SonarQube Quality Gate') {
            steps {
                timeout(time: 5, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                sh '''
                    docker build --no-cache \
                      -t "$BACKEND_IMAGE" \
                      -f BlogReact/backend/Dockerfile \
                      BlogReact/backend

                    docker build --no-cache \
                      -t "$FRONTEND_IMAGE" \
                      -f BlogReact/frontend/Dockerfile \
                      BlogReact/frontend
                '''
            }
        }

        stage('Trivy Security Scan') {
            steps {
                sh '''
                    trivy image \
                      --severity HIGH,CRITICAL \
                      --exit-code 1 \
                      "$BACKEND_IMAGE"

                    trivy image \
                      --severity HIGH,CRITICAL \
                      --exit-code 1 \
                      "$FRONTEND_IMAGE"
                '''
            }
        }

        stage('Push Images to ECR') {
            steps {
                sh '''
                    aws ecr get-login-password --region "$AWS_REGION" \
                      | docker login \
                          --username AWS \
                          --password-stdin \
                          "$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com"

                    docker push "$BACKEND_IMAGE"
                    docker push "$FRONTEND_IMAGE"
                '''
            }
        }

        stage('Deploy to Amazon EKS') {
            steps {
                sh '''
                    aws eks update-kubeconfig \
                      --region "$AWS_REGION" \
                      --name "$EKS_CLUSTER"

                    kubectl set image deployment/blogapp-backend \
                      backend="$BACKEND_IMAGE" \
                      -n "$K8S_NAMESPACE"

                    if ! kubectl rollout status deployment/blogapp-backend \
                      -n "$K8S_NAMESPACE" --timeout=300s; then
                        kubectl rollout undo deployment/blogapp-backend \
                          -n "$K8S_NAMESPACE"
                        exit 1
                    fi

                    kubectl set image deployment/blogapp-frontend \
                      frontend="$FRONTEND_IMAGE" \
                      -n "$K8S_NAMESPACE"

                    if ! kubectl rollout status deployment/blogapp-frontend \
                      -n "$K8S_NAMESPACE" --timeout=300s; then
                        kubectl rollout undo deployment/blogapp-frontend \
                          -n "$K8S_NAMESPACE"
                        exit 1
                    fi

                    kubectl get deployments -n "$K8S_NAMESPACE"
                '''
            }
        }
    }

    post {
        success {
            echo 'Project-04 CI/CD pipeline completed successfully!'
        }

        failure {
            echo 'Project-04 CI/CD pipeline failed. Check the stage logs.'
        }

        always {
            sh '''
                docker logout "$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com" \
                  >/dev/null 2>&1 || true
            '''
        }
    }
}
