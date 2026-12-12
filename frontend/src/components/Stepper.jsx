import { Check } from 'lucide-react';

export default function Stepper({ currentStep, steps, theme = 'light' }) {
  const isLight = theme === 'light';

  return (
    <div className="flex items-center justify-center gap-4 mb-8">
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const isCompleted = stepNumber < currentStep;
        const isCurrent = stepNumber === currentStep;

        return (
          <div key={index} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`
                  w-10 h-10 rounded-full flex items-center justify-center font-semibold
                  ${
                    isCompleted || isCurrent
                      ? 'bg-purple-600 text-white'
                      : isLight
                      ? 'bg-gray-200 text-gray-500'
                      : 'bg-gray-700 text-gray-400'
                  }
                `}
              >
                {isCompleted ? (
                  <Check className="w-6 h-6" />
                ) : (
                  stepNumber
                )}
              </div>
              <span
                className={`mt-2 text-sm font-medium ${
                  isCompleted || isCurrent
                    ? 'text-purple-600'
                    : isLight
                    ? 'text-gray-500'
                    : 'text-gray-400'
                }`}
              >
                {step}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div
                className={`
                  w-16 h-0.5 mx-2 -mt-5
                  ${
                    isCompleted
                      ? 'bg-purple-600'
                      : isLight
                      ? 'bg-gray-200'
                      : 'bg-gray-700'
                  }
                `}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
